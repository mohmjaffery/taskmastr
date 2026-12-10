# Taskmastr

An iPhone home-screen app for you and your friends. Each person sets their own activities (workouts, work, study, anything) and the days they're due, then posts a photo as proof. A post only counts once a friend approves it.

Everything here is free: Supabase (database, logins, photos) and Vercel (hosting).

## 1. Database (Supabase, about 5 minutes)

1. Make a free account at https://supabase.com and create a new project.
2. Open **SQL Editor** > **New query**. Paste in all of `supabase/setup.sql`, change `pick-a-crew-code-here` to your own crew code, then press **Run**.
3. Open **Project Settings** > **API**. Copy the **Project URL** and the **anon / publishable key** into `app/config.js`.
4. Optional: under **Authentication** > **Sign In / Providers** > **Email**, turn off **Confirm email** so friends can sign in right away, without the email step.

Already set up from an older version (called Proof)? Run `supabase/migration-002-icons.sql` once the same way (SQL Editor > New query > paste > Run). It adds activity icons and keeps all your data. Run it before you deploy the new app.

## 2. Hosting (Vercel)

1. Install the command line tool: `npm i -g vercel`
2. In a terminal, go into the `app` folder, run `vercel login`, then run `vercel deploy --prod`.
3. You get a web address like `https://your-project.vercel.app`.
4. In Supabase, go to **Authentication** > **URL Configuration** and set **Site URL** to that address.

When you change the app, bump the `CACHE` name in `app/sw.js` before deploying so phones pick up the new version.

## Making changes (for friends)

The live app updates by itself from this repo: every change saved to the `main` branch goes live in about a minute. Vercel's **Root Directory** is set to `app`.

1. Open a file on GitHub (for example `app/app.js`), click the pencil icon, make your change, then click **Commit changes**.
2. If you changed how the app looks or works, also open `app/sw.js` and bump the number in `CACHE` (for example `taskmastr-v4` to `taskmastr-v5`), so phones load the new version.
3. Not a collaborator? Click **Fork**, make the change in your copy, and open a pull request. The owner merges it.

Never upload `.env` files or tokens. `app/config.js` only holds the public Supabase key, which is meant to be public.

## 3. Put it on an iPhone

1. Open the address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open Taskmastr from the home screen. It runs full-screen, like any other app.
4. Create an account, enter your name and the crew code, then add your activities.

Send the same address and the crew code to your friends.

iPhones remember the name and icon from when you added the app. To see a new name or logo, delete the old icon from the home screen and add it again from Safari. Your account and data stay.

## How it works

- **Today**: what's due today, with one **Post photo** button each. Anything you post shows as a small done row. **Post something else** covers extra sessions and earlier days (up to a week back).
- **Feed**: friends' posts that need your OK at the top, with a big **Approve** button, then recent posts.
- **Crew**: this week for everyone. Swipe sideways (or tap a name) to see each person's Monday to Sunday: blue means approved, light blue is waiting, dashed is missed. Tap a day to open its photo, or one of your own to post. **Photos** opens that person's numbers, activities and photos.
- **Me**: your numbers (this week, waiting, streak, last 90 days), your activities (add, edit, archive), name and sign out.
- **Icons**: every activity has an icon. Pick one from the library when you add or edit an activity; typing a name like "Swimming" or "Study" picks a matching one for you.
- Approval: any one friend approves a post and it counts. You can't approve your own.
- Preview with sample data: open the app with `?demo` on the end of the address.

## Files

- `app/`: the app itself (`index.html` has the look and the icon drawings, `app.js` has everything else).
- `supabase/`: database setup and changes.
- `tools/make-icons.js`: redraws the home-screen icons (`node tools/make-icons.js`).
- `tools/serve.js`: a small local server for previewing (`node tools/serve.js`, then open http://localhost:5173/?demo).
