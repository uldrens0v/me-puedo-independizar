import { folds } from "./mark";

export function MapMark() {
  return (
    <svg viewBox="0 0 36 32" aria-hidden="true">
      {folds.map(([d, fill]) => (
        <path key={d} d={d} fill={fill} />
      ))}
    </svg>
  );
}
