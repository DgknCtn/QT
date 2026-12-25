import { Button } from "@/components/ui-kit/button";
import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { approveMentee, rejectMentee } from "../actions";
import { smallAction } from "../parts";

/** Let a student in, or take the access back. */
export function AccessButtons({ userId, status }: { userId: string; status: string }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      {status !== "REJECTED" && (
        <ConfirmButton
          question={status === "PENDING" ? "Talep reddedilsin mi?" : "Erişim kaldırılsın mı?"}
          detail="Dersleri göremez. İlerlemesi saklanır; istersen sonra yeniden onaylarsın."
          confirmLabel={status === "PENDING" ? "Reddet" : "Erişimi kaldır"}
          onConfirm={rejectMentee.bind(null, userId)}
          className={smallAction}
        >
          {status === "PENDING" ? "Reddet" : "Erişimi kaldır"}
        </ConfirmButton>
      )}
      {status !== "ACTIVE" && (
        <form action={approveMentee.bind(null, userId)}><Button type="submit" variant="primary" className="px-3 py-1.5 text-xs">Onayla</Button></form>
      )}
    </div>
  );
}
