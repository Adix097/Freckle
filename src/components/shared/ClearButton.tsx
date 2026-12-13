export default function ClearButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Clear search"
      onClick={onClick}
      className="grid size-5 shrink-0 place-items-center rounded-full bg-slate text-[10px] text-ash hover:text-bone"
    >
      ✕
    </button>
  );
}
