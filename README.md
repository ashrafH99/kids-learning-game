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
1. Create the parent account at `/setup`.
2. **Overview → Add child**: give each child a name, username, 4-digit PIN and school year.
3. On each child's device, **log in once as the parent**. That device then shows the children's names and avatars on the student login screen. Other devices require typing the username.
4. Children log in with their username and PIN.

---

## Is the backend real?

**Yes — in local mode.** Everything runs through a real Node.js server (Next.js API routes):

| Concern | How it's handled |
|---|---|
| Storage | A persistent JSON database at `data/eduquest-db.json`, written atomically after each transaction |
| Parent auth | Email + password (scrypt hash), lockout after 5 failed attempts |
| Student auth | Username + 4-digit PIN (scrypt hash), 5-minute lockout after 5 wrong PINs |
| Sessions | Signed, HttpOnly cookies (HMAC-SHA256) |
| Marking | Server-side only. Students never receive answer keys, and exams reveal nothing until submitted |
| Coins | Server-side ledger with idempotency keys, a daily limit, once-per-question-per-day payouts and no negative balances |
| Isolation | Every student query is scoped to the logged-in student. Parents only see their own children |

**Supabase is _not_ connected.** No credentials were provided. A complete, tested PostgreSQL schema with Row Level Security and server-side reward functions is ready in `supabase/schema.sql`. See [docs/SUPABASE_MIGRATION.md](docs/SUPABASE_MIGRATION.md) for the migration path and exactly what you need to provide.

**Hosting note:** Vercel's filesystem is not persistent, so **local mode must not be deployed to Vercel**. Run it on a home computer or mini-PC, or on any VPS or Docker host with a persistent disk. Deploying to Vercel requires the Supabase migration.

### Environment variables (all optional)
| Variable | Purpose |
|---|---|
| `EDUQUEST_DATA_DIR` | Where to store the database (default `./data`) |
| `EDUQUEST_SECRET` | Cookie-signing secret (default: random, generated and stored in the DB on first run) |
| `EDUQUEST_SETUP_CODE` | If set, the first-run parent setup requires this code. Use it if the server is reachable by others |
| `EDUQUEST_SECURE_COOKIES=1` | Mark cookies `Secure`. Enable when serving over HTTPS |

**Backups:** copy `data/eduquest-db.json`.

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

The E2E script covers your 16-step family journey plus security checks: 71 assertions. These include no answer keys sent to students, no year mixing, idempotent rewards under parallel requests, once-per-day question payouts, the daily cap, exam secrecy, purchase races, cross-student access attempts, parents-only APIs, PIN lockout and CSV import. Use an empty data dir for each run.

## Tech
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Recharts · jsPDF. Server logic lives in `src/lib/server/`, and the single API router is in `src/app/api/[...path]/route.ts`.
