import { usePins, type Pin } from "@/features/library/pins";
import { PinIcon } from "@/components/shared/icons";

export default function PinButton({ pin }: { pin: Pin }) {
  const pinned = usePins((s) =>
    s.items.some((p) => p.kind === pin.kind && p.ref === pin.ref),
  );
  const toggle = usePins((s) => s.toggle);
  return (
    <button
      onClick={() => toggle(pin)}
      aria-pressed={pinned}
      className="flex items-center gap-2 rounded-full border border-slate px-4 py-2 text-sm text-ash hover:text-bone"
    >
      <PinIcon className="size-4" />
      {pinned ? "Unpin" : "Pin to Home"}
    </button>
  );
}
