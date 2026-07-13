import { AlertTriangle, Check } from "lucide-react";
import { NUTRIENT_DEFS } from "@/lib/nutrition/types";
import type { DvProgress } from "@/lib/nutrition/calculate";

function formatAmount(value: number): string {
  if (value >= 100) return Math.round(value).toString();
  if (value >= 10) return value.toFixed(1).replace(/\.0$/, "");
  return value.toFixed(2).replace(/\.?0+$/, "");
}

/**
 * A single-ratio meter per the dataviz spec: thin fill, same-ramp track,
 * value text in text tokens. Limits (sodium) escalate to warning/critical
 * with an icon + label so state is never color-alone.
 */
export function DvMeter({ progress }: { progress: DvProgress }) {
  const { key, intake, target, percent, direction } = progress;
  const def = NUTRIENT_DEFS[key];
  const clamped = Math.min(percent, 100);

  const isLimit = direction === "limit";
  const overLimit = isLimit && percent > 100;
  const nearLimit = isLimit && !overLimit && percent >= 80;

  const fillColor = overLimit
    ? "var(--viz-critical)"
    : nearLimit
      ? "var(--viz-warning)"
      : "var(--viz-meter-fill)";

  return (
    <div className="grid gap-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{def.label}</span>
        <span className="text-muted-foreground">
          {formatAmount(intake)} / {formatAmount(target)} {def.unit}
        </span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: "var(--viz-meter-track)" }}
        role="meter"
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${def.label}: ${Math.round(percent)}% of daily ${isLimit ? "limit" : "target"}`}
      >
        <div
          className="h-full rounded-full transition-[width]"
          style={{ width: `${clamped}%`, backgroundColor: fillColor }}
        />
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {Math.round(percent)}% of {isLimit ? "limit" : "goal"}
        </span>
        {overLimit && (
          <span className="flex items-center gap-1 font-medium" style={{ color: "var(--viz-critical)" }}>
            <AlertTriangle className="h-3 w-3" aria-hidden /> Over limit
          </span>
        )}
        {nearLimit && (
          <span className="flex items-center gap-1 font-medium text-foreground">
            <AlertTriangle className="h-3 w-3" aria-hidden /> Approaching limit
          </span>
        )}
        {!isLimit && percent >= 100 && (
          <span
            className="flex items-center gap-1 font-medium"
            style={{ color: "var(--viz-success-text)" }}
          >
            <Check className="h-3 w-3" aria-hidden /> Goal met
          </span>
        )}
      </div>
    </div>
  );
}
