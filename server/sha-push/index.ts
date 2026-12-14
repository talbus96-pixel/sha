// Sha — breathing reminders sent as phone notifications (Web Push).
// Runs as the Supabase Edge Function "sha-push" in the project "Ken EU", but uses only
// Sha's own "sha" schema there: it never reads or writes any of Ken's tables.
//
// POST { action: 'public-key' }                      → the key a phone needs to subscribe
// POST { action: 'subscribe', subscription, times, anchors, days, tz, title, body, lines, action, url }
//                                                    → save (or update) this phone's reminders
// POST { action: 'unsubscribe', endpoint }           → forget this phone
// POST { action: 'test', endpoint }                  → one test notification to that phone
// POST { action: 'send' } + x-sha-token header       → send every reminder that is due (the timer)
//
// Deployed with JWT verification off: the app has no accounts, and the timer has its own password.

import webpush from 'npm:web-push@3.6.7'
import postgres from 'npm:postgres@3.4.5'

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 3 })

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

let vapidReady: Promise<string> | null = null

/** Sha's own push keys, made once on first use and kept in sha.secrets. Returns the public key. */
function ensureVapid(): Promise<string> {
  vapidReady ??= (async () => {
    const read = async () => {
      const rows = await sql`select key, value from sha.secrets where key in ('vapid_public', 'vapid_private')`
      const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
      return { pub: map.vapid_public as string | undefined, priv: map.vapid_private as string | undefined }
    }
    let { pub, priv } = await read()
    if (!pub || !priv) {
      const keys = webpush.generateVAPIDKeys()
      await sql`insert into sha.secrets (key, value) values
                ('vapid_public', ${keys.publicKey}), ('vapid_private', ${keys.privateKey})
                on conflict (key) do nothing`
      ;({ pub, priv } = await read())
    }
    webpush.setVapidDetails('mailto:sha-app@example.com', pub!, priv!)
    return pub!
  })().catch((e) => {
    vapidReady = null
    throw e
  })
  return vapidReady
}

const DAYS = ['daily', 'sunthu', 'weekdays']
const isTime = (t: unknown) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

async function subscribe(b: Record<string, unknown>) {
  const sub = b.subscription as { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | undefined
  const endpoint = sub?.endpoint
  if (!endpoint || !/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !sub?.keys?.p256dh || !sub?.keys?.auth)
    return json({ error: 'bad subscription' }, 400)
  // times and their optional anchors ("After coffee") travel as two lists in the same order
  const rawAnchors = Array.isArray(b.anchors) ? b.anchors : []
  const pairs = new Map<string, string>()
  ;(Array.isArray(b.times) ? b.times : []).forEach((t: unknown, i: number) => {
    if (isTime(t) && !pairs.has(t as string) && pairs.size < 4) pairs.set(t as string, text(rawAnchors[i], 24).trim())
  })
  const times = [...pairs.keys()]
  const anchors = [...pairs.values()]
  const lines = (Array.isArray(b.lines) ? b.lines : []).map((l: unknown) => text(l, 160)).filter(Boolean).slice(0, 8)
  const action = text(b.action, 30)
  const days = DAYS.includes(b.days as string) ? (b.days as string) : 'daily'
  let tz = text(b.tz, 64) || 'UTC'
  const [known] = await sql`select exists (select 1 from pg_timezone_names where name = ${tz}) as ok`
  if (!known.ok) tz = 'UTC'
  const title = text(b.title, 120) || 'Sha'
  const body = text(b.body, 300)
  const url = /^https:\/\//.test(text(b.url, 500)) ? text(b.url, 500) : '/'
  // last_slot starts at "now", so a time that already passed today isn't sent late.
  await sql`
    insert into sha.subscriptions (endpoint, p256dh, auth, times, anchors, days, tz, title, body, lines, action, url, last_slot)
    values (${endpoint}, ${sub.keys.p256dh}, ${sub.keys.auth}, ${times}, ${anchors}, ${days}, ${tz}, ${title}, ${body},
            ${lines}, ${action}, ${url}, sha.now_slot(${tz}))
    on conflict (endpoint) do update set
      p256dh = excluded.p256dh, auth = excluded.auth, times = excluded.times, anchors = excluded.anchors,
      days = excluded.days, tz = excluded.tz, title = excluded.title, body = excluded.body,
      lines = excluded.lines, action = excluded.action, url = excluded.url,
      last_slot = greatest(sha.subscriptions.last_slot, excluded.last_slot), updated_at = now()`
  return json({ ok: true })
}

interface Row {
  endpoint: string; p256dh: string; auth: string; title: string; body: string; url: string
  times?: string[]; lines?: string[]; anchors?: string[]; action?: string
}

/** The notification for one reminder time: "{anchor} · {line}". The line rotates by day and time,
 * so the same time doesn't show the same line two days running. slot: '2026-12-14T09:00' (local). */
function message(s: Row, slot: string) {
  const time = slot.slice(11, 16)
  const i = Math.max(0, (s.times ?? []).indexOf(time))
  const day = Math.floor(Date.parse(slot.slice(0, 10) + 'T00:00:00Z') / 86400000)
  const lines = s.lines?.length ? s.lines : [s.body]
  const line = lines[(((day + i) % lines.length) + lines.length) % lines.length]
  const anchor = s.anchors?.[i] ?? ''
  return { title: s.title, body: anchor ? `${anchor} · ${line}` : line, url: s.url, tag: 'sha-reminder', action: s.action || undefined }
}

/** Sends one notification; forgets the phone if its push service says it's gone. */
async function push(s: { endpoint: string; p256dh: string; auth: string }, payload: Record<string, unknown>) {
  try {
    await webpush.sendNotification(
      { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
      JSON.stringify(payload),
      { TTL: 30 * 60 },
    )
    return true
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode
    if (status === 404 || status === 410) await sql`delete from sha.subscriptions where endpoint = ${s.endpoint}`
    else console.error('push failed', status, (e as Error).message)
    return false
  }
}

async function sendDue(req: Request) {
  const [row] = await sql`select value from sha.secrets where key = 'cron_token'`
  if (!row || req.headers.get('x-sha-token') !== row.value) return json({ error: 'unauthorized' }, 401)
  await ensureVapid()
  const due = await sql`select * from sha.claim_due()`
  const results = await Promise.all(
    due.map((s) => push(s as never, message(s as unknown as Row, s.slot))),
  )
  return json({ due: due.length, sent: results.filter(Boolean).length })
}

async function test(b: Record<string, unknown>) {
  const endpoint = text(b.endpoint, 1000)
  const [s] = await sql`select *, sha.now_slot(tz) as now from sha.subscriptions where endpoint = ${endpoint}`
  if (!s) return json({ error: 'not found' }, 404)
  await ensureVapid()
  // as the first time's reminder would look today
  const first = (s.times as string[])[0] ?? '00:00'
  const sent = await push(s as never, { ...message(s as unknown as Row, `${String(s.now).slice(0, 10)}T${first}`), tag: 'sha-test' })
  return json({ sent })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)
  try {
    const b = await req.json().catch(() => ({}))
    switch (b.action) {
      case 'public-key':
        return json({ publicKey: await ensureVapid() })
      case 'subscribe':
        return await subscribe(b)
      case 'unsubscribe':
        await sql`delete from sha.subscriptions where endpoint = ${text(b.endpoint, 1000)}`
        return json({ ok: true })
      case 'test':
        return await test(b)
      case 'send':
        return await sendDue(req)
      default:
        return json({ error: 'unknown action' }, 400)
    }
  } catch (e) {
    console.error(e)
    return json({ error: 'server error' }, 500)
  }
})
