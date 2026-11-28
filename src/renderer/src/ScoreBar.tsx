import { clampPct } from "./format";

/** Two overlaid bars for an incumbent and a candidate score, toned by the direction of change. */
export function ScoreBar({ before, after }: { before: number; after: number }) {
  const tone = after > before ? "up" : after < before ? "down" : "flat";
  return (
    <div className={`scorebar ${tone}`} aria-hidden="true">
      <span className="scorebar-before" style={{ width: `${clampPct(before)}%` }} />
      <span className="scorebar-after" style={{ width: `${clampPct(after)}%` }} />
    </div>
  );
}
