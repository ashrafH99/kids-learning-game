import { redirect } from "next/navigation";

/** AI question drafts are switched off: new questions are added in the Question Bank (by hand or CSV import). */
export default function DraftsAdmin() {
  redirect("/admin/questions");
}
