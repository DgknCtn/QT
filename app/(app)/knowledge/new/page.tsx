import { requireAdminPage } from "@/lib/auth";
import { ConceptForm } from "../concept-form";

export default async function NewConceptPage() {
  await requireAdminPage();
  return (
    <div className="max-w-2xl mx-auto">
      <ConceptForm />
    </div>
  );
}
