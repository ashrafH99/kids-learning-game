# EduQuest Malaysia 🇲🇾
**Learn, Play, Earn & Level Up!** — *Belajar, Main, Kumpul Syiling & Naik Tahap!*

A family-only, gamified learning RPG for Malaysian primary school children (KSSR Year 1–6), with a parent monitoring dashboard. English is the default interface language, with a one-tap switch to Bahasa Melayu.

> Every family is private: parents only ever see their own children. There is no chat, no ads, no real-money purchases and no public leaderboard (the leaderboard is siblings-only).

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

### How accounts work
1. **Parent signs up** (home page → *Sign up free*, or `/setup`) with name, email and password. Any parent can register; every family's data is private.
2. **Parent adds children** (*Overview → Add child*): child's name, school level (Standard 1–6), avatar (character, skin tone, hairstyle, hair colour), and a **4-digit PIN typed twice**. Siblings must have different PINs. Edit a child, reset a PIN, deactivate or **remove** a child (removal deletes all of that child's progress; you type the child's name to confirm) from the child's page → *Edit profile / PIN*.
3. **Link each family device once:** log in as the parent on the tablet/phone/computer the children use. From then on, opening the game shows **“Who's playing?”** with each child's avatar, name and level.
4. **Child taps their profile → enters their PIN → plays.** No email, no password, no username. 5 wrong PINs lock that profile for 5 minutes. A child's PIN only works for their own profile and only on a device linked to their family.
5. **Second parent (optional):** *Settings → Parents* adds another parent login that sees the same children. *Settings → Change my password* for every parent.
6. Shared device that isn't yours? *“Not your family's device? Unlink”* at the bottom of the profile screen removes the link.

---

## Add to Home Screen

The game can be installed on phones and tablets with its own icon, and opens full screen without the browser's address bar. It needs HTTPS (Vercel provides it) and an internet connection to play.

- **iPhone / iPad:** open the site in **Safari** → *Share* → *Add to Home Screen* → *Add* (leave *Open as Web App* on if it is shown).
- **Android:** open the site in **Chrome** → *⋮* → *Add to Home screen* → *Install*.

The app may ask you to log in again the first time, because iOS can keep its data separate from Safari's. Icons don't update on devices that already saved the site: delete the old icon and add it again.

To change the logo, edit the two SVG files in `assets/app-icon` and run `npm run icons`. App name and colours are in `src/app/manifest.ts`.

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
   
4. **Deploy**, open the site and press **Sign up free**. The table `eduquest_store` is created automatically on first request.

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
| Isolation | Every student query is scoped to the logged-in student. Every parent query is scoped to that parent's family: children, reports, settings, shop prices and the family's own questions. Sample questions are shared read-only; editing one creates a family copy |

`supabase/schema.sql` is an optional, fully normalised schema with Row Level Security for a future move to Supabase tables and APIs (see [docs/SUPABASE_MIGRATION.md](docs/SUPABASE_MIGRATION.md)); it is **not required** for Vercel.

### Owner Control Panel (`/admin`)
A private page for the website owner showing four live numbers from the database: **Website Visitors** (unique browsers, anonymous first-party cookie, bots ignored, no IP stored), **Parents Registered**, **Children Registered** and **Children Played** (children with at least one game played). Numbers refresh every 30 seconds.

There is no sign-up for it. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) as server environment variables, redeploy, then log in at `/admin`. The owner session is a separate signed HttpOnly cookie; parent and child logins can never read `/api/admin/*`. 5 wrong passwords lock owner login for 15 minutes.

**Registration links:** *Generate New Registration Link* makes one new link (`/register/<token>`) for up to 100 parent accounts. Each link has its own count and never affects the others; the history lists every link ever made. Only a successfully created account uses a place, counted in the same transaction that creates the account, so a link can never pass 100. A full link shows "Registration Link Expired". Links are stored in the `registrationLinks` collection (created automatically, no migration to run), and each account keeps the `registrationLinkId` it came from. Ordinary sign-up at `/setup` is separate and has no such limit. A link replaces `EDUQUEST_SETUP_CODE`, and the limit of 5 sign-ups per network per hour applies only to ordinary sign-up.

### Environment variables
| Variable | Purpose |
|---|---|
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Owner login for `/admin` (password 12+ characters). Without them `/admin` shows "not set up" |
| `DATABASE_URL` (or `POSTGRES_URL`) | Use Postgres storage. Required on Vercel |
| `EDUQUEST_SECRET` | Cookie-signing secret (default: random, stored in the database) |
| `EDUQUEST_SETUP_CODE` | Optional. If set, parents must enter this code to sign up (invite-only site) |
| `EDUQUEST_DATA_DIR` | Local mode: where to store the database (default `./data`) |
| `EDUQUEST_SECURE_COOKIES=1` | Local mode: mark cookies `Secure` when serving over HTTPS |
| `ANTHROPIC_API_KEY` | Optional. Turns on **AI question drafts** in `/admin/drafts` (server-only, never sent to the browser). Get a key at console.anthropic.com → API Keys. Without it the page says AI is not connected; everything else works |
| `RESEND_API_KEY` | Optional. Turns on **parent password reset by email** (Parent Login → Forgot password?). Get a key at resend.com → API Keys (server-only). Without it the Forgot password page says email is not set up |
| `EMAIL_FROM` | Needed with `RESEND_API_KEY`: the sender, on a domain verified in Resend, e.g. `EduQuest <noreply@yourdomain.com>` |
| `APP_URL` | Optional. The site address used in reset-email links (e.g. `https://eduquest.my`). On Vercel the production address is used automatically |
| `EDUQUEST_AI_MODEL` | Optional. AI model for drafts (default `claude-opus-5-5`) |

**Backups:** local mode: copy `data/eduquest-db.json` and `data/images/`. Postgres: use Supabase/Neon backups, or `pg_dump --table='eduquest_*'`.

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
- **Question Bank plan:** parents see which tier the owner assigned them (Normal, Premium or Pro). The Question Bank itself is managed only by the Super Admin (see below).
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
- **Visual and interactive questions**: besides multiple choice, true/false, fill-in and matching, the bank has *put in order* (tap or drag; sentences, numbers, life cycles, events), *spot the mistake*, *number line* (tap the point), picture options, picture matching, passages (comprehension) and labelled diagrams. Pictures are drawn by the app from small specs (counting objects, fraction shapes, clocks, Malaysian money, rulers, scales, jugs, bar charts, pictographs, place-value blocks, grids, 3D cubes, coordinates, plant/insect/fish/circuit/water-cycle/tooth diagrams). For every counting, money, clock, measuring, fraction or area picture the server checks that **what is drawn matches the answer** (5 apples drawn ⇒ the answer must be 5), so a wrong picture can never reach a child.
- Every year has its own content (number ranges, topics and KBAT/HOTS questions grow with the year). Questions carry their **learning standard in words**, a **KBAT** flag and their **format**; nothing is labelled as an official UASA question. English questions test English (no "translate this word" questions).
- **21,000 questions**: all 7 subjects × 6 years, 500 per subject per year (see Question Bank tiers below). Questions are stored in `content/questions/`, not in components.
- **Every sample question is flagged "unverified"**: DSKP references are placeholders (`KSSR Tahun N · Topic — sampel, rujukan DSKP perlu disahkan guru`). No official DSKP codes were invented. Verify and edit them in the Super Admin Question Bank (`/admin/questions`).
- **Sejarah** is a KSSR subject from **Year 4**. Year 1–3 Sejarah content is clearly labelled *“Kenali Malaysia (Pengayaan)”* enrichment.
- To add content without code changes, use **CSV import** in the Super Admin Question Bank (`/admin/questions`), or add lines to `content/questions/<subject>.psv`, run `node scripts/qbank/generate.mjs` and restart: the new lines go into the bank files and are merged automatically. See [docs/CONTENT.md](docs/CONTENT.md).

---

## Testing

```bash
npm run validate-content
```

```bash
npm run test:formats
```

`validate-content` loads all 21,000 questions through the server's own parser (answer keys, pictures match the answer, no duplicates, no "UASA" labels). `test:formats` checks, for every question, that the right answer as the quiz sends it is graded correct, wrong answers are graded wrong, and what a child receives never contains the answer key ("put in order" items never start in order).

```bash
EDUQUEST_DATA_DIR=/tmp/eq-test PORT=3100 npm start
```

In a second terminal:

```bash
BASE=http://localhost:3100 EDUQUEST_DATA_DIR=/tmp/eq-test npm run test:e2e
```

To test Postgres mode instead, start the server with `DATABASE_URL=...` (an empty database) and run the test with the same `DATABASE_URL` (needs `psql` installed).

To include the AI drafts flow without calling a real AI, run `node scripts/mock-anthropic.mjs` and start the server with `ANTHROPIC_API_KEY=test ANTHROPIC_BASE_URL=http://localhost:4545`. Without a key the test checks that generation refuses honestly and says what to set.

To include the password-reset email flow without sending real email, run `MOCK_OUTBOX=/tmp/outbox.jsonl node scripts/mock-email.mjs`, start the server with `RESEND_API_KEY=test EMAIL_FROM="EduQuest <noreply@test.local>" RESEND_BASE_URL=http://localhost:4546`, and run the test with the same `MOCK_OUTBOX`. Without it the test checks that the Forgot password page says plainly that email is not set up.

The E2E script covers your 16-step family journey plus the parent and child account system and security checks: about 225 assertions (set `ADMIN_EMAIL`/`ADMIN_PASSWORD` for both the server and the test to include the owner panel). These include parent sign-up, family privacy, child profiles (avatar, PIN confirmation, unique PINs, edit, PIN reset, removal), profile + PIN login on linked devices only, no answer keys sent to students, no year mixing, idempotent rewards under parallel requests, once-per-day question payouts, the daily cap, exam secrecy, purchase races, cross-student access attempts, parents-only APIs, Question Bank tiers (Super Admin only, enforced on the server), PIN lockout, CSV import, the picture library (upload, replace, remove, SVG refused, parents and children refused) and AI drafts (never published without approval). Use an empty data dir for each run.

## Tech
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Recharts · jsPDF. Server logic lives in `src/lib/server/`, and the single API router is in `src/app/api/[...path]/route.ts`.

## Read Aloud (text-to-speech)

Every quiz question has a big 🔊 button beside it. This covers practice, exams, challenges and the question games.
- **What it reads:** tapping it reads the question and its answer options exactly as shown: A–D, True/False or Betul/Salah, or both columns of a matching question. It **never** reads the correct answer, hints, feedback or pictures. Maths symbols and blanks are spoken as words ("7 darab 8 sama dengan tempat kosong"), and options that are only a punctuation mark are read by name ("koma", "comma").
- **No autoplay:** nothing plays until the child taps. Moving to the next question stops it.
- **Controls:** while reading, the button becomes ⏸ Pause, then ▶ Resume, and a ⏹ Stop button appears. Tap 🔊 again to replay as often as needed.
- **Language:** each part is detected on its own, so a Malay question uses a Malay voice and an English one an English voice, even within one quiz. For example, English questions with Malay options get both voices.
- **Speed:** Malay is read at 0.72× and English at 0.9× of the voice's default, because Malay voices are much faster at the same setting. Change `RATE` in `src/lib/client/readAloud.ts` to adjust.
- **Voices:** it prefers a natural Malaysian voice (`ms-MY`). If the device has no Malay voice it uses the closest one (Indonesian) and shows a note. English prefers `en-GB`, then other English voices.
- **Browser support:** it uses the browser's built-in Web Speech API (Chrome, Edge, Safari, Android, iPad/iPhone); nothing is sent to a server and no API key is needed. Where a browser has no speech support, the button shows a friendly message instead.
- **Code:** `src/lib/client/readAloud.ts` and `src/components/ReadAloud.tsx`. Browser test: `node scripts/read-aloud-test.cjs` (app running on an empty data dir).

## Islamic Studies or Moral Education (set by the parent)

Each child has one setting, **Islamic Studies** (Pendidikan Islam) or **Moral Education** (Pendidikan Moral). The parent picks it when creating the child's profile; it is required, and saved per child in the database. This setting is the single source of truth:
- **Challenges** (all five, plus the True/False Speed game) automatically include only the chosen subject. Children are never asked, and nothing sent from the Challenges page can change it.
- **Changing it:** the parent changes it on the Parent Dashboard (child → *Edit profile*). Challenges follow the new setting immediately. Each child's setting is separate.
- **Where it shows:** the dashboard shows the setting on every child card.
- **Older profiles:** children created before this setting existed were converted automatically on the first start: the old "Non-Muslim" → Moral Education, "Muslim" → Islamic Studies, or the child's earlier pick in Challenges. A child with none shows a "Choose now" reminder on the dashboard, and Challenges include neither subject until the parent chooses.
- **Practice and exams** are not affected: they follow the subjects switched on in Settings.

## Question Bank tiers (Super Admin only)

The Question Bank is managed only from the Owner Control Panel (`/admin` → **Question Bank**, or `/admin/questions`). Parents cannot see or change it.

**Structure:** every subject has a separate bank for each school year: Mathematics Year 1, Mathematics Year 2, … Mathematics Year 6, and the same for every other subject (7 subjects × 6 years = 42 banks). Tier limits apply to each bank on its own and are never shared across subjects or years.

| Tier | Questions per subject, per school year |
| --- | --- |
| Normal (default) | 50 |
| Premium | 200 |
| Pro | 500 |

- Each question is labelled Normal, Premium or Pro. A tier includes the tiers below it, up to its limit in each bank: every bank holds 50 Normal + 150 Premium + 300 Pro questions, so a Normal family gets 50, Premium 200 and Pro 500 per subject, per school year. The limits are set in one place, `src/lib/tiers.ts`.
- The owner can also give a single child a different tier ("Change for this child"). The owner does not choose school years: practice is open for every year from Year 1 to Year 6, while exams, challenges, games and progress use the year the parent set on the child's profile.
- The owner assigns each parent a tier on `/admin` (the drop-down under the parent's name). It can be changed at any time and takes effect immediately for all of that parent's children and any second parent.
- On `/admin/questions`, the grid shows every bank (subject × year) and, counted from the stored questions, how many each tier really gets from it against the target (e.g. `Normal 50/50 · Premium 200/200 · Pro 500/500`); click a bank to add, edit, delete, re-tier or switch off its questions. CSV import accepts an optional `tier` column.
- Enforced on the server: practice, exams, challenges, games, topic lists and progress counts only ever use questions in the family's tier. The admin API returns 401 for parents, children and visitors.
- Adding a question to a bank whose tier is already full (for example a 51st Normal question for Mathematics Year 3), or switching a question back on in a full bank, is refused, so the limits always hold. Switch one off or delete it first to make room.
- Questions that parents had written before the bank moved to the Super Admin were moved into the shared bank **switched off**, so the owner can review them before any child sees them.

**Built-in questions (fully populated banks):** all 42 banks ship full, 21,000 questions in total, in `content/questions/bank/<subject>.psv` (a 10th column gives the tier). These files are built by `scripts/qbank/generate.mjs` and include the original hand-written questions from `content/questions/<subject>.psv`. Mathematics questions are computed (the answer is calculated, so it is always right); the other subjects are built from curated KSSR fact tables (states and capitals, Rukun Negara, Rukun Islam, solat, surah facts, the Jawi alphabet, animals, plants, materials, nilai murni scenarios and so on), each asked in several ways (multiple choice, true/false, fill-in). Every question is checked by the same rules as the server, wrong options are always taken from facts with a different answer, and no question text repeats inside a bank.

**Even topics:** in every bank, questions are spread evenly over the bank's topics, and this holds at every tier: the Normal 50, the Premium 200 and the Pro 500 each have the same number of questions per topic (the largest and smallest topic differ by at most one). Science uses the five KSSR areas (Kemahiran Saintifik, Sains Hayat, Sains Fizikal, Sains Bahan, Bumi dan Sains Angkasa). Sejarah Years 4–6 uses three themes (Sejarah Negara, Identiti Negara, Negeri-Negeri Malaysia). Moral uses six (Diri Sendiri, Keluarga, Sekolah, Masyarakat, Alam Sekitar dan Negara, Nilai Murni). The detailed topic is kept as the subtopic, e.g. `Kesultanan Melayu Melaka · …`.

On every start the server brings the database in line with these files:
- a built-in question the owner never edited is updated to its current version, or retired if the bank no longer ships it. `content/questions/bank/shipped.txt` records every version ever shipped, so edits can be told apart;
- the server then **tops up** each bank: it counts the active questions a bank already has per tier and adds only the missing built-in ones until it reaches 50 / 200 / 500.

A full, current bank gets nothing. Questions the owner edited, imported or wrote are never touched, and questions the owner deleted are never added back. To regenerate the files after changing a generator, run `node scripts/qbank/generate.mjs` (or `… generate.mjs mt sn` for some subjects): it stops with an error if any bank would have fewer than 500 questions, and it prints the topic spread of every bank. All generated questions are marked *unverified* with a KSSR reference note; please have a teacher review them over time (they can be edited or switched off on `/admin/questions`).

**Database (Postgres mode):** questions live in their own table, one row per question:

```sql
eduquest_questions (
  id text primary key,
  subject text, year smallint,          -- which bank
  tier text check (tier in ('normal','premium','pro')),
  enabled boolean, position bigint,     -- stable order inside a bank
  data jsonb,                           -- question, options, answer, explanation, reference
  updated_at timestamptz
)
index eduquest_questions_bank_idx (subject, year, tier, position)
```

The table and index are created automatically on first start. Older databases that kept all questions in one JSON row are converted automatically on the first request after deploying. Only changed questions are written. Each server keeps an in-memory index per bank, and other server instances reload when the bank changes. Tested with every bank full: child requests take about 5–12 ms.

**Adding a subject or school year later:** add the subject to `SubjectId`, `SUBJECT_IDS` and `SUBJECTS` in `src/lib/subjects.ts` (optionally with `content/questions/<id>.psv`), or extend `SCHOOL_YEARS` in the same file. The new banks appear in the admin grid automatically; no database change is needed.

## Pictures and AI question drafts (Super Admin only)
- **Pictures** (`/admin/images`): upload, replace, rename/describe and remove pictures. Pictures are shrunk in the browser (at most 1024 px, WebP/JPEG) and the server accepts only real PNG, JPEG or WebP files up to 700 KB (SVG is refused). In the Question Bank editor, add a picture to the question or to each answer option; the editor shows a live preview of what the child will see. Replacing a picture updates every question using it; removing one asks first and takes it off its questions. Pictures are stored in Postgres (`eduquest_images`) or in `data/images/` in local mode. Use your own pictures or ones you may use, with no copyrighted characters.
- **AI drafts** (`/admin/drafts`, needs `ANTHROPIC_API_KEY`): choose year, subject, topic, learning standard, difficulty, format and tier; the AI writes KSSR-style questions as **drafts**. Each draft is checked like every other question (answer key, picture matches the answer, duplicates, no "UASA" label) and is **never shown to children until you approve it**. You can edit, reject (with a reason) or regenerate it. Approving adds it to the Question Bank with its tier (tier limits apply; if a bank is full you can add it switched off). The AI call runs on the server only, outside the database lock.
- Every route is protected by the Super Admin session on the server (`requireAdmin`); parents and children get 401.
