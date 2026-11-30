import { answer, useDialog } from "@/lib/dialog";
import Modal, { btnGhost, btnPrimary } from "@/components/shared/Modal";

export default function ConfirmHost() {
  const open = useDialog((s) => s.open);
  if (!open) return null;
  return (
    <Modal title={open.title} onClose={() => answer(false)}>
      <p className="mb-6 text-sm text-ash">{open.message}</p>
      <div className="flex gap-2">
        <button
          autoFocus
          onClick={() => answer(true)}
          className={`${btnPrimary} flex-1`}
        >
          {open.confirmLabel ?? "Confirm"}
        </button>
        <button onClick={() => answer(false)} className={`${btnGhost} flex-1`}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}
