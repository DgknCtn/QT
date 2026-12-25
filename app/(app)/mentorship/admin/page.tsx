import { redirect } from "next/navigation";

/** The mentor's panel is the section's own front page; old links still work. */
export default function MentorAdminPage() {
  redirect("/mentorship");
}
