import Link from "next/link";
import { Button } from "@/components/ui-kit/button";
import { saveLesson } from "../../../../actions";
import { Card, Field, HTTPS_ONLY } from "../../../../parts";

type Lesson = { id: string; title: string; videoUrl: string | null; documentUrl: string | null; content: string | null; isPublished: boolean };

export function LessonForm({ courseId, chapterId, lesson }: { courseId: string; chapterId: string; lesson?: Lesson }) {
  return (
    <Card>
      <form action={saveLesson} className="space-y-4">
        {lesson && <input type="hidden" name="id" value={lesson.id} />}
        <input type="hidden" name="chapterId" value={chapterId} />
        <input type="hidden" name="courseId" value={courseId} />
        <Field label="Başlık"><input name="title" required maxLength={200} defaultValue={lesson?.title} className="field-input" /></Field>
        <Field label="Video bağlantısı" optional><input name="videoUrl" type="url" {...HTTPS_ONLY} defaultValue={lesson?.videoUrl ?? ""} placeholder="https://www.youtube.com/watch?v=…" className="field-input" /></Field>
        <Field label="Doküman bağlantısı" optional><input name="documentUrl" type="url" {...HTTPS_ONLY} defaultValue={lesson?.documentUrl ?? ""} placeholder="https://…" className="field-input" /></Field>
        <Field label="Ders notları" optional><textarea name="content" rows={12} defaultValue={lesson?.content ?? ""} placeholder="Markdown yazabilirsin: ## başlık, - liste, **kalın**" className="field-input resize-y" /></Field>
        <label className="flex items-center gap-2 text-sm text-secondary">
          <input name="isPublished" type="checkbox" value="true" defaultChecked={lesson?.isPublished ?? true} />
          Öğrenciler görsün
        </label>
        <div className="flex gap-2">
          <Button type="submit" variant="primary">{lesson ? "Kaydet" : "Dersi ekle"}</Button>
          <Link href={`/mentorship/admin/courses/${courseId}`} className="inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium text-secondary hover:underline">Vazgeç</Link>
        </div>
      </form>
    </Card>
  );
}
