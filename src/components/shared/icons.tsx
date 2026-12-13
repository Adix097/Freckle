import type { ReactNode } from "react";

type P = { className?: string };
const mk =
  (d: ReactNode, solid = false) =>
  ({ className = "size-5" }: P) => (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={solid ? "currentColor" : "none"}
      stroke={solid ? "none" : "currentColor"}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {d}
    </svg>
  );

export const PlayIcon = mk(<path d="M7 4l13 8-13 8z" />, true);
export const PauseIcon = mk(<path d="M6 4h4v16H6zM14 4h4v16h-4z" />, true);
export const NextIcon = mk(<path d="M5 4l10 8-10 8zM17 4h3v16h-3z" />, true);
export const PrevIcon = mk(<path d="M19 4L9 12l10 8zM7 4H4v16h3z" />, true);
export const SearchIcon = mk(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-5-5" />
  </>,
);
export const VolumeIcon = mk(
  <path d="M11 5L6 9H2v6h4l5 4zM16 8a5 5 0 0 1 0 8" />,
);
export const PlusIcon = mk(<path d="M12 5v14M5 12h14" />);
export const HeartIcon = ({
  className = "size-5",
  filled = false,
}: {
  className?: string;
  filled?: boolean;
}) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z" />
  </svg>
);
export const HomeIcon = mk(
  <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
);
export const LibraryIcon = mk(<path d="M4 4v16M9 4v16M14 6l6 14" />);
export const EchoIcon = mk(
  <>
    <circle cx="12" cy="12" r="2" />
    <path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" />
  </>,
);
export const ChevronDownIcon = mk(<path d="M6 9l6 6 6-6" />);
export const ShuffleIcon = mk(
  <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />,
);
export const RepeatIcon = mk(
  <path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />,
);
export const ChevronUpIcon = mk(<path d="M6 15l6-6 6 6" />);
export const MoreIcon = mk(<><circle cx="5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="19" cy="12" r="1.3" fill="currentColor" /></>);
export const PinIcon = mk(<path d="M12 17v5M9 3h6l-1 6 3 4H7l3-4z" />);
export const QueueIcon = mk(<path d="M3 6h13M3 12h13M3 18h8M17 14l5 3-5 3z" />);
