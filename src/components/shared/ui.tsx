import type { ReactNode } from "react";

export function Label({
  children,
  className = "text-smoke",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`font-display text-[10px] font-bold uppercase tracking-[0.12em] ${className}`}
    >
      {children}
    </span>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-slate bg-graphite ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="font-display text-lg font-semibold tracking-tight">
        {children}
      </h2>
      {action}
    </div>
  );
}
