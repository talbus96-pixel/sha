# Sha's notification server

Sha has no server of its own for the app itself (it's plain files on GitHub Pages). Only the
**reminder notifications** need one, because a phone won't let a closed web app wake itself up.
That small server part lives in Supabase, in the project **"Ken EU"** (the free plan allows only
two active projects, so Sha shares Ken's project), kept fully apart from Ken:

| Part | Name in Supabase | What it is |
|---|---|---|
| A separate "drawer" in the database | schema `sha` | Sha's two tables. Ken's tables are in `public`; nothing of Sha's is there. Not reachable from the internet directly. |
| Phones that turned notifications on | `sha.subscriptions` | push address, times, days, time zone, the text to show (in the phone's language) |
| Sha's own keys | `sha.secrets` | its push keys (made automatically on first use) and the timer's password. Separate from Ken's keys. |
| The function | Edge Function `sha-push` | saves / removes a phone, sends a test, and sends due reminders |
| The timer | cron job `sha-reminders` | every minute checks whether any phone is due; only then wakes `sha-push` |

The files here are copies of what runs there:
- `setup.sql`: the database part (was run once in the SQL editor; safe to run again).
- `sha-push/index.ts`: the function (deployed with "Verify JWT" off: Sha has no accounts).

It was set up directly, not as a "migration", so Ken's list of migrations is untouched.

## How a reminder travels
1. On the phone, Reminders → "Send me a notification at these times". The phone asks permission
   and gives a private push address. `js/reminders.js` sends it, with the times, days, time zone
   and the notification text, to `sha-push`, which stores it in `sha.subscriptions`.
2. Every minute the timer asks the database "is any phone due?" (`sha.due_slot`). A reminder
   stays due for 10 minutes, and `last_slot` remembers the last one sent, so each is sent once.
3. If so, `sha-push` sends the notification. `service-worker.js` shows it, and tapping it opens Sha.
4. Turning the switch off removes the phone's row. A phone that no longer exists is removed
   automatically the first time a send fails with "gone".

## To remove it all
In Supabase → SQL editor:
```sql
select cron.unschedule('sha-reminders');
drop schema sha cascade;
```
then delete the Edge Function `sha-push` (Edge Functions → sha-push → Delete).
