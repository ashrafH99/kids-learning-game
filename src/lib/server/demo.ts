import type { DB } from "../types";

/**
 * The demo account was removed. A database that used it can still hold its records (one parent marked
 * `demo` and its children): they can no longer be opened (see getAuth) and are left out of the owner's
 * statistics.
 */
export function demoIds(db: DB) {
  const parents = new Set(db.parents.filter((p) => p.demo).map((p) => p.id));
  return { parents, students: new Set(db.students.filter((s) => parents.has(s.parentId)).map((s) => s.id)) };
}
