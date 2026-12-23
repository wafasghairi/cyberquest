# Turn on online accounts (Supabase, free)

CyberQuest can ask players to **sign in with an email and password**, then saves their progress online so it follows them to any device.
GitHub Pages can't store accounts by itself, so the game uses **Supabase**, a service with a free plan.
Until you do the steps below, the game works as before, and progress stays in the browser.

It takes about 15 minutes. Prices and limits can change, so check Supabase's pricing page before you start.

---

## 1. Create a Supabase project

1. Go to <https://supabase.com> and sign up (a GitHub account works).
2. Click **New project**. Name it `cyberquest`, choose a strong database password (you won't need it in the game), and pick the region closest to you.
3. Wait until the project has finished setting up.

## 2. Create the save table (copy and paste)

1. In the left menu, open **SQL Editor**, then start a new query.
2. Paste all of this and click **Run**:

```sql
-- One save per player. Only the owner can read or change it.
create table public.saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null check (pg_column_size(data) < 200000),
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

create policy "Players read their own save"   on public.saves for select using (auth.uid() = user_id);
create policy "Players create their own save" on public.saves for insert with check (auth.uid() = user_id);
create policy "Players update their own save" on public.saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Players delete their own save" on public.saves for delete using (auth.uid() = user_id);

-- Signed-in players may use the table (the rules above still limit them to their own row).
grant select, insert, update, delete on public.saves to authenticated;
```

The `row level security` lines are the important part. Without them, anyone could read every save.

## 3. Tell Supabase where your game lives

Open **Authentication → URL Configuration**:

- **Site URL**: your game's address, for example `https://YOUR-NAME.github.io/cyberquest/`
- **Redirect URLs**: add the same address.

The links in confirmation and password-reset emails send players back to this address.

## 4. Copy your two keys into the game

1. Open **Settings → API Keys** (the **Connect** button at the top also shows them).
2. Copy the **Project URL** and the **publishable key** (it starts with `sb_publishable_`).
3. Open `js/cloud-config.js` in the game folder and fill them in:

```js
CQ.cloudConfig = {
  url: 'https://abcdefghijklmno.supabase.co',
  key: 'sb_publishable_xxxxxxxxxxxxxxxx'
};
```

> **Never** paste the **secret** key (`sb_secret_…`) or the old **service_role** key here. Those keys can read and change everything.
> The publishable key is meant to be public. The table rules from step 2 keep each save private.

4. Upload the changed `js/cloud-config.js` to GitHub.

## 5. Test it

1. Open your game on GitHub Pages. After the start-up text, the **AGENT LOGIN** panel appears.
2. Choose **Create account**, then type your email and a password of at least 8 characters.
3. Open the confirmation email, click its link, and sign in.
4. Play a mission. The top bar shows **Saved online**.
5. Open the game on your phone and sign in with the same account. Your progress is there.

If you had progress before accounts existed, your **first** sign-in in that browser moves it into your account.

---

## Good to know (free plan)

| Limit | What it means for you |
|---|---|
| **2 emails per hour** with Supabase's built-in email sender | Only about 2 sign-ups or password resets per hour. That's fine for you and a few friends. For more players, connect your own email sender (**custom SMTP**, in the Authentication settings), or turn off **Confirm email** in the **Email** provider settings under Authentication (then anyone can sign up with any address). |
| **Projects pause after 1 week with no activity** | If nobody plays for a week, sign-in stops working. Open your Supabase dashboard and click **Restore project**. |
| **2 free projects** | CyberQuest uses only one. |

## Problems?

| What you see | Fix |
|---|---|
| "The online save table is missing" | Run the SQL from step 2 again. |
| "Could not reach the account service" | Check the internet connection, and check that `url` in `js/cloud-config.js` is exact. A paused project also causes this; see above. |
| The confirmation link opens the wrong page | Fix **Site URL** and **Redirect URLs** (step 3). |
| "Password reset links only work on the published website" | Reset emails can't open a file on your computer. Use the GitHub Pages address. |
| You want to play without an account | Empty both values in `js/cloud-config.js`. |

To delete a player's account, open **Authentication → Users** in the dashboard and delete the user. Their save is deleted with it.
