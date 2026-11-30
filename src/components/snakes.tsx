import type { ReactNode } from "react";

type P = { className?: string };

const svg = (children: ReactNode, className: string) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

const Head = ({ d, t }: { d: string; t?: string }) => (
  <path
    fillRule="evenodd"
    fill="currentColor"
    stroke="none"
    d={d}
    transform={t}
  />
);

const RING_HEAD =
  "M8.1 4a4.6 2.6 0 1 0 9.2 0a4.6 2.6 0 1 0 -9.2 0zM13.3 3.27a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0z";
const SKIP_HEAD =
  "M8.42 3.9a4 2.4 0 1 0 8 0a4 2.4 0 1 0 -8 0zM12.87 3.23a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0z";
const SHUF_A =
  "M15.9 17a3.3 2.1 0 1 0 6.6 0a3.3 2.1 0 1 0 -6.6 0zM19.47 16.41a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0z";
const SHUF_B =
  "M15.9 7a3.3 2.1 0 1 0 6.6 0a3.3 2.1 0 1 0 -6.6 0zM19.47 6.41a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0z";

const Ouroboros = () => (
  <>
    <path d="M15.76 4.94A8 8 0 1 1 9 4.58" />
    <Head d={RING_HEAD} t="rotate(4 12.7 4)" />
  </>
);

export const SnakeRepeat = ({ className = "size-6" }: P) =>
  svg(<Ouroboros />, className);

export const SnakeRepeatOne = ({ className = "size-6" }: P) =>
  svg(
    <>
      <Ouroboros />
      <path d="M10.8 11.2L12.3 10.3V15" />
    </>,
    className,
  );

export const SnakeShuffle = ({ className = "size-6" }: P) =>
  svg(
    <>
      <path d="M2.5 7C8.5 7 9 17 15 17L16.2 17" />
      <path d="M2.5 17C4.9 17 6.42 15.4 7.76 13.48" />
      <path d="M9.74 10.52C11.08 8.6 12.6 7 15 7L16.2 7" />
      <Head d={SHUF_A} />
      <Head d={SHUF_B} />
    </>,
    className,
  );

const SkipRing = () => (
  <>
    <path d="M19.83 10.34A8 8 0 1 1 13.39 4.12" />
    <Head d={SKIP_HEAD} />
  </>
);

const Ten = () => (
  <text
    x="12"
    y="15.4"
    textAnchor="middle"
    fontSize="8"
    fontWeight="700"
    fill="currentColor"
    stroke="none"
  >
    10
  </text>
);

export const SkipFwdIcon = ({ className = "size-6" }: P) =>
  svg(
    <>
      <SkipRing />
      <Ten />
    </>,
    className,
  );

export const SkipBackIcon = ({ className = "size-6" }: P) =>
  svg(
    <>
      <g transform="translate(24 0) scale(-1 1)">
        <SkipRing />
      </g>
      <Ten />
    </>,
    className,
  );

export const SnakeLoader = ({ className = "size-5" }: P) => (
  <SnakeRepeat
    className={`${className} animate-spin [animation-duration:1.6s]`}
  />
);
