import { symbol } from "./mark";

export function MapMark() {
  return (
    <svg viewBox="-12 -10 264 196" aria-hidden="true">
      <path
        d={symbol}
        fill="none"
        stroke="var(--accent,#184cd5)"
        strokeWidth="17"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
