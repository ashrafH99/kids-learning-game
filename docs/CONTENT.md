# Adding curriculum content

## Option A — CSV import (no restart, recommended)
Go to **Parent panel → Question Bank → Import CSV**. Download the template, fill it in with Excel or Google Sheets, then import.

Columns: `year, subject, topic, subtopic, difficulty, type, question, options, answer, explanation`

| Field | Values |
|---|---|
| `subject` | `bm` Bahasa Melayu · `en` English · `mt` Matematik · `sn` Sains · `sj` Sejarah · `pi` Pendidikan Islam · `pm` Pendidikan Moral |
| `difficulty` | 1 easy · 2 medium · 3 hard |
| `type` | `mcq`, `tf`, `fill`, `match` |
| `options` | mcq: `A;B;C;D` · match: `left=right;left=right` · tf and fill: empty |
| `answer` | mcq: exact option text · tf: `true`/`false` · fill: accepted answers separated by `~` (e.g. `0.7~0,7`) · match: empty |

Invalid rows are reported individually and skipped; duplicates are skipped.

## Option B — content files
Add lines to `content/questions/<subject>.psv` (pipe-separated, same 9 fields minus `subject`), run `node scripts/qbank/generate.mjs` (it adds them to the bank files in `content/questions/bank/`, keeping every topic even) and `npm run validate-content`, then restart the server. New questions merge in automatically while their bank has room; Super Admin edits and deletions are preserved.

## Curriculum references
Sample questions carry a placeholder reference and `verified = false`. Once a teacher has confirmed the DSKP standard, edit the question, enter the reference (e.g. the *Standard Pembelajaran* code), and tick **Reference verified**.

## Vocabulary for mini games
`content/vocab.json` holds `{ year, en, ms, emoji }` entries used by the Spelling, Vocabulary Matching and Memory games.
