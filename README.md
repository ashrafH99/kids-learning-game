# EduQuest Malaysia 🇲🇾
**Learn, Play, Earn & Level Up!** — *Belajar, Main, Kumpul Syiling & Naik Tahap!*

A family-only, gamified learning RPG for Malaysian primary school children (KSSR Year 1–6), with a parent monitoring dashboard. Bahasa Melayu is the default interface language, with a one-tap switch to English.

> Built for **one family**. There is no public registration, no chat, no ads, no real-money purchases and no public leaderboard.

---

## Quick start (local mode)

Requirements: **Node.js 20+**.

```bash
npm install
```

```bash
npm run build
```

```bash
npm start
```

Open **http://localhost:3000**. The first visit asks you to create the **parent account** (one time only). After that, setup is locked.

To use it from tablets and phones on your home Wi-Fi, open `http://<your-computer's-LAN-IP>:3000` on those devices. The server listens on all interfaces.

For development with hot reload, use `npm run dev`.

### First steps
1. **Parent sign up:** on a new site, the home page and the parent login page show a green **Sign up as parent** button (`/setup`). This works once; after that the family is locked and nobody else can sign up.
2. **Overview → Add child**: give each child a name, username, 4-digit PIN and school year.
3. On each child's device, **log in once as the parent**. That device then shows the children's names and avatars on the student login screen. Other devices require typing the username.
4. Children log in with their username and PIN. Children never sign up themselves; the parent creates their accounts.
5. **Second parent (optional):** the main parent opens **Settings → Parents**, enters the other parent's name, email and a temporary password. They log in, see the same children, and can change their password under **Settings → Change my password**.

---

## Deploy to Vercel

Vercel can't keep files between requests, so on Vercel the app stores its data in a **PostgreSQL database** (free tier of Supabase or Neon is plenty for a family).

1. **Create a database** (pick one):
   - **Supabase:** create a project → *Project Settings → Database → Connection string* → copy the **Transaction pooler** URI (port `6543`) and put your database password in it.
   - **Neon:** in Vercel, open your project → *Storage → Create → Neon*. It adds `DATABASE_URL` for you.
2. **Import the repo in Vercel:** *Add New → Project →* pick `kids-learning-game`. Framework is detected as Next.js; no build settings need changing.
3. **Environment variables** (*Settings → Environment Variables*):

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the connection string from step 1 (skip if Neon added it) |
   | `EDUQUEST_SECRET` | a long random string, e.g. output of `openssl rand -hex 32` |
   | `EDUQUEST_SETUP_CODE` | a code only you know, asked once when creating the parent account |

4. **Deploy**, open the site, go to **/setup**, enter your setup code and create the parent account. The table `eduquest_store` is created automatically on first request.

No Supabase API keys are needed: the app talks to Postgres only from the server, so nothing secret ever reaches the browser.

## Is the backend real?

**Yes.** Everything runs through a real Node.js server (Next.js API routes), with two storage modes chosen automatically:

| Mode | When | Storage |
|---|---|---|
| **Postgres** | `DATABASE_URL` is set (Vercel, Supabase, Neon, any PostgreSQL) | Table `eduquest_store`; every request runs in one SQL transaction behind an advisory lock, so many serverless instances can't double-pay rewards or double-buy items |
| **Local** | no `DATABASE_URL` (home PC, mini-PC, VPS) | `data/eduquest-db.json`, written atomically after each change |

| Concern | How it's handled |
|---|---|
| Parent auth | Email + password (scrypt hash), lockout after 5 failed attempts |
| Student auth | Username + 4-digit PIN (scrypt hash), 5-minute lockout after 5 wrong PINs |
| Sessions | Signed, HttpOnly cookies (HMAC-SHA256); `Secure` automatically on Vercel |
| Marking | Server-side only. Students never receive answer keys, and exams reveal nothing until submitted |
| Coins | Server-side ledger with idempotency keys, a daily limit, once-per-question-per-day payouts and no negative balances |
| Isolation | Every student query is scoped to the logged-in student. Parents only see their own children |

`supabase/schema.sql` is an optional, fully normalised schema with Row Level Security for a future move to Supabase tables and APIs (see [docs/SUPABASE_MIGRATION.md](docs/SUPABASE_MIGRATION.md)); it is **not required** for Vercel.

### Environment variables
| Variable | Purpose |
|---|---|
| `DATABASE_URL` (or `POSTGRES_URL`) | Use Postgres storage. Required on Vercel |
| `EDUQUEST_SECRET` | Cookie-signing secret (default: random, stored in the database) |
| `EDUQUEST_SETUP_CODE` | Code required to create the parent account. Required on Vercel |
| `EDUQUEST_DATA_DIR` | Local mode: where to store the database (default `./data`) |
| `EDUQUEST_SECURE_COOKIES=1` | Local mode: mark cookies `Secure` when serving over HTTPS |

**Backups:** local mode: copy `data/eduquest-db.json`. Postgres: use Supabase/Neon backups, or `pg_dump --table=eduquest_store`.

---

## Features

**Student (ages 7–12)**
- **Home:** avatar, level and XP bar, coins, streak, overall progress, 3 daily quests (claim for +50 coins), learning worlds per subject, recent badges, and a *Continue Learning* button.
- **Learn (Practice):** choose year (own year or lower, if the parent allows), subject, topic and difficulty. Unlimited practice. After each answer it shows correct or incorrect, the correct answer, an explanation and coins earned.
- **Exams:** 10, 20, 30 or 50 questions. Single-subject or all-subject (always the student's own year). Optional timer. Multiple choice, true/false, fill-in-the-blank and matching. Autosave and resume, a question navigator, a submit confirmation, automatic marking, a review of incorrect answers, and history.
- **Challenges:** Beat the Clock, Perfect Score, 10 Question, Mixed Subject and Daily Streak.
- **Mini games:** Number Challenge (generated per year), Spelling, Vocabulary Matching, Science Challenge, Memory Cards and True/False Speed.
- **Family leaderboard:** weekly XP among siblings only. Parents can turn it off.
- **My Character:** 4 character types, 6 skin tones, 8 hair colours, and 8 equipment slots with live preview. Avatars are layered SVG, so any combination works and new items only need a new drawing key.
- **Reward Shop:** 10 categories, about 50 items (common to legendary), a try-on preview, purchase confirmation and Buy & Wear.
- **My Collection:** Owned, Equipped, Locked, Achievement Rewards, Rare Collectibles and Badges, with a completion %.
- **14 achievements**, some unlocking special items (e.g. 100 correct Maths answers → Math Wizard Hat; 100% in a Science exam → Science Explorer Costume; 7-day streak → Flame Medal).
- Synthesized sound effects (toggle), coin animations, confetti, and level-up and badge celebrations.

**Parent**
- **Overview:** children count, questions answered, accuracy, average exam score, sessions, learning time, overall progress and a comparison chart.
- **Per child:** profile and PIN management, stats, subject performance bars and chart, **weak topic detection** (<60% over ≥3 attempts) with recommendations, an all-topics breakdown, a 14-day trend, exam history with full review, activity, coin ledger, purchases and equipped items, and coin adjustment or bonuses.
- **Exams**, **Activity** (filter by child, subject, mode and date), **Rewards & Shop** (all transactions, purchases, item prices and availability, disabling categories).
- **Question Bank:** add, edit, delete, enable or disable questions, CSV import with a template, and verified/unverified reference flags.
- **Settings:** enable subjects, leaderboard, lower-year practice, daily coin limit and every reward value.
- **Reports:** weekly, monthly, examination and subject performance, exported as **CSV** or **PDF**.

### Default coin rules
| Activity | Coins |
|---|---:|
| Each correct answer (once per question per day) | 10 |
| 5 consecutive correct | +20 |
| Complete 10 questions in a session | +30 |
| Daily quest | +50 |
| 100% in an exam (≥10 questions) | +100 |
| 7-day streak | +150 |

Wrong answers never deduct coins. The default daily earning limit is 600 coins (configurable). Parent bonuses bypass the limit.

---

## Curriculum content
- **466 sample questions**: all 7 subjects × 6 years, with at least 10 per subject per year. Questions are stored in `content/questions/*.psv`, not in components.
- **Every sample question is flagged "unverified"**: DSKP references are placeholders (`KSSR Tahun N · Topic — sampel, rujukan DSKP perlu disahkan guru`). No official DSKP codes were invented. Verify and edit them in the Question Bank.
- **Sejarah** is a KSSR subject from **Year 4**. Year 1–3 Sejarah content is clearly labelled *“Kenali Malaysia (Pengayaan)”* enrichment.
- To add content without code changes, use **CSV import** in the parent panel, or add lines to `content/questions/<subject>.psv` and restart. New lines are merged automatically. See [docs/CONTENT.md](docs/CONTENT.md).

---

## Testing

```bash
npm run validate-content
```

```bash
EDUQUEST_DATA_DIR=/tmp/eq-test PORT=3100 npm start
```

In a second terminal:

```bash
BASE=http://localhost:3100 EDUQUEST_DATA_DIR=/tmp/eq-test npm run test:e2e
```

To test Postgres mode instead, start the server with `DATABASE_URL=...` (an empty database) and run the test with the same `DATABASE_URL` (needs `psql` installed).

The E2E script covers your 16-step family journey plus security checks: 71 assertions. These include no answer keys sent to students, no year mixing, idempotent rewards under parallel requests, once-per-day question payouts, the daily cap, exam secrecy, purchase races, cross-student access attempts, parents-only APIs, PIN lockout and CSV import. Use an empty data dir for each run.

## Tech
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Recharts · jsPDF. Server logic lives in `src/lib/server/`, and the single API router is in `src/app/api/[...path]/route.ts`.
