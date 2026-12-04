# Migrating EduQuest from Local Mode to Supabase

> **Just want to run on Vercel with Supabase?** You don't need this guide. Set `DATABASE_URL` to your Supabase *Transaction pooler* connection string (see README → *Deploy to Vercel*). The app then stores its data in Supabase Postgres (table `eduquest_store`).
>
> This guide is for a later, optional move to the fully normalised tables in `supabase/schema.sql` (useful if you want to query data in the Supabase dashboard or use Supabase APIs directly).

## Current state (honest summary)
- ✅ **Local mode works end to end.** It has a real server, persistent file database, hashed credentials and server-validated rewards.
- ✅ **`supabase/schema.sql` exists and has been tested.** It loads cleanly into PostgreSQL 16, and its functions have been run against sample data: bcrypt PIN verification, idempotent and daily-capped `award_coins`, atomic `purchase_item` (duplicates blocked) and `parent_adjust_coins` (never negative).
- ✅ **The app can already use Supabase Postgres** as its store via `DATABASE_URL` (one row per collection).
- ❌ **The app does not use the normalised tables below yet.** An adapter for them still has to be written (see step 4).

## What you need to provide
From your Supabase project (**Project Settings → API**):

| Value | Where it goes | Secret? |
|---|---|---|
| Project URL (`https://xxxx.supabase.co`) | `NEXT_PUBLIC_SUPABASE_URL` | No |
| `anon` public key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No (protected by RLS) |
| `service_role` key | `SUPABASE_SERVICE_ROLE_KEY` | **Yes.** Server-side env var only (e.g. Vercel → Environment Variables). Never in frontend code or git |
| A long random string | `EDUQUEST_SECRET` | Yes. Signs student session cookies |

Also enable **Email** auth in Supabase Auth, and turn **off** public sign-ups (Auth → Providers → Email → *Allow new users to sign up* = off). Then create the parent user from the Supabase dashboard (Auth → Users → Add user).

## Steps
1. **Create the schema.** Open SQL Editor and paste `supabase/schema.sql`, then run it.
2. **Seed content.** Load subjects, topics, questions and answer options from `content/questions/*.psv`, shop items from `src/lib/shopCatalog.ts`, and achievements and quests from `src/lib/game.ts`. A seed script can reuse `parseLine()` from `src/lib/server/content.ts`.
3. **Move existing family data (optional).** Map `data/eduquest-db.json` collections one-to-one: `students` → `students` + `student_profiles` + `avatar_configurations`; `sessions` → `learning_activities` + `examination_*`; `coinTx` → `coin_transactions`; `inventory` → `student_inventories`; `attempts` → `question_attempts`. Existing scrypt PIN hashes can't be converted to bcrypt, so **reset each child's PIN** after migrating.
4. **Write the adapter.** Every database access goes through `read()` and `tx()` in `src/lib/server/db.ts`, called from `economy.ts`, `sessions.ts`, `student.ts` and `parent.ts`. Replace the reward and purchase paths with RPC calls (`award_coins`, `purchase_item`, `parent_adjust_coins`, `verify_student_pin`) using a server-only Supabase client created with the service-role key. Replace parent login with Supabase Auth (`signInWithPassword`). Keep the existing signed cookie for students.
5. **Deploy to Vercel** with the environment variables above, plus `EDUQUEST_SECURE_COOKIES=1`.

## Why students don't use Supabase Auth
Children log in with a 4-digit PIN, which is too weak to expose directly to a public auth endpoint. The PIN is checked server-side by `verify_student_pin`, which runs with the service role and has a lockout. The Next.js server then issues its own short-lived signed cookie. Students never get database credentials, so they can only reach their own data through the server's scoped API.
