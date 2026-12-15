# anfgcottawa

ANFGC Ottawa leadership calendar. People pick their role(s) on the sign-up page and subscribe to a calendar with only their meetings. Admins edit meetings and roles at `/admin`.

## How it fits together

| Piece | What it does |
|---|---|
| Supabase `roles`, `meetings` | The roles and meetings. Anyone can read them; only admins can change them. |
| Supabase `signups` | Sign-ups from the form (also copied to the Google Sheet). Only admins can read them. |
| `index.html` | Sign-up page. Reads roles and meetings from Supabase. |
| `admin/` | Admin page. Admins sign in with email and password, edit, then **Publish changes**. |
| `netlify/functions/calendar.mjs` | Serves `/calendar.ics?roles=…` (one person's feed) and `/event.ics` (every meeting). |
| `netlify/functions/config.mjs` | Serves `/config.js` to the pages: the Supabase settings from Netlify's environment variables, and the Google Sheet link. |
| `lib/supabase.js` | Reads those settings in functions, and fetches table rows. |
| `lib/ics.js` | Turns meeting rows into calendar text. |

## Setting up Supabase (once)

1. In the Supabase dashboard, open **SQL Editor → New query**, paste `supabase/schema.sql` and run it. Then do the same with `supabase/seed.sql` (the starting roles and meetings).
2. **Authentication → Sign In / Providers**: turn off *Allow new users to sign up*, so only people you add can have accounts.
3. Add each admin:
   - **Authentication → Users → Add user → Create new user**, with their email and a password (tick *Auto confirm user*).
   - In the SQL Editor: `insert into public.admins (email) values ('their@email.com');` (lower case).
4. **Project Settings → API Keys** (or *API*): copy the **Project URL** and the **publishable** key into Netlify (**Site configuration → Environment variables**) as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then redeploy. Never use the `service_role` / secret key in this site: `/config.js` shows these values to every visitor.

To remove an admin, delete them under Authentication → Users and run `delete from public.admins where email = '…';`.

## Viewing sign-ups

On the admin page, choose **Sign-Ups** in the sidebar. You can search by name or ministry, filter by role, or filter by meeting (this shows everyone whose roles include that meeting). Click a column heading to sort. **Excel** and **PDF** download the rows currently shown, so filter first to export one meeting's list. Sign-ups are also in the Supabase dashboard under **Table Editor → signups**.

## Notes

- A role's id (shown under it on the admin page, e.g. `pastors`) is part of people's calendar links. Renaming a role is fine; its id never changes.
- Old `emerging-pastors` links still work and give the Emerging Leaders meetings.
- Subscribed calendars refresh on their own schedule (often every few hours), so changes can take a while to show up.
