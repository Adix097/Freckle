import { useEffect, type InputHTMLAttributes, type ReactNode } from "react";
import { useMobile } from "@/hooks/useMobile";

export const btnPrimary =
  "rounded-full bg-bone px-6 py-2.5 text-sm font-bold text-ink hover:opacity-90 disabled:pointer-events-none disabled:opacity-40";
export const btnGhost =
  "rounded-full border border-slate px-6 py-2.5 text-sm text-ash hover:text-bone";
export const btnSmall =
  "rounded-full border border-slate px-4 py-1.5 text-xs text-ash hover:text-bone disabled:pointer-events-none disabled:opacity-50";

export function Field({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-ash">{label}</span>
      <input
        {...props}
        className="w-full rounded-xl border border-slate bg-ink px-3.5 py-3 text-sm text-bone outline-none transition-colors placeholder:text-smoke focus:border-ash"
      />
    </label>
  );
}

type Props = { title: string; onClose: () => void; children: ReactNode };

export default function Modal({ title, onClose, children }: Props) {
  const mobile = useMobile();

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 flex bg-ink/80 ${mobile ? "items-end" : "items-center justify-center"}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[90dvh] flex-col border border-slate bg-graphite ${
          mobile
            ? "w-full rounded-t-3xl border-b-0"
            : "w-[min(420px,92vw)] rounded-3xl"
        }`}
      >
        {mobile && (
          <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-slate" />
        )}
        <div className="flex shrink-0 items-center justify-between px-6 pb-3 pt-5">
          <h2 className="font-display text-lg font-bold tracking-tight">
            {title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 place-items-center rounded-full text-smoke hover:text-bone"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto px-6 pb-6">{children}</div>
      </div>
    </div>
  );
}
