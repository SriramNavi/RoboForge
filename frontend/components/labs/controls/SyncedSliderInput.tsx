"use client";

import { useEffect, useId, useMemo, useState } from "react";

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function decimalsFor(step: number, precision?: number) {
  if (typeof precision === "number") return precision;
  const text = String(step);
  if (!text.includes(".")) return 0;
  return Math.min(6, text.split(".")[1]?.length ?? 0);
}

function alignToStep(value: number, min: number, step: number) {
  if (!Number.isFinite(value) || step <= 0) return value;
  const steps = Math.round((value - min) / step);
  return min + steps * step;
}

function formatValue(value: number, step: number, precision?: number) {
  const decimals = decimalsFor(step, precision);
  const fixed = value.toFixed(decimals);
  const trimmed = fixed.replace(/\.?0+$/, "");
  return trimmed === "" || trimmed === "-" ? "0" : trimmed;
}

function isTemporaryInput(value: string) {
  return value === "" || value === "-" || value === "." || value === "-." || /^-?\d+\.$/.test(value);
}

export function SyncedSliderInput({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  description,
  disabled = false,
  precision,
  clampOnBlur = true,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  description?: string;
  disabled?: boolean;
  precision?: number;
  clampOnBlur?: boolean;
}) {
  const generatedId = useId();
  const inputId = `${generatedId}-input`;
  const sliderId = `${generatedId}-slider`;
  const cleanValue = Number.isFinite(value) ? clamp(value, min, max) : min;
  const [draft, setDraft] = useState(() => formatValue(cleanValue, step, precision));

  useEffect(() => {
    setDraft(formatValue(cleanValue, step, precision));
  }, [cleanValue, precision, step]);

  const commit = (nextValue: number) => {
    if (!Number.isFinite(nextValue)) return;
    const stepped = alignToStep(nextValue, min, step);
    const next = clampOnBlur ? clamp(stepped, min, max) : stepped;
    const normalized = Number(formatValue(next, step, precision));
    onChange(Number.isFinite(normalized) ? normalized : next);
  };

  const inputMode = useMemo(() => (step % 1 === 0 ? "numeric" : "decimal"), [step]);

  return (
    <div className="grid min-w-0 gap-1.5">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <label htmlFor={sliderId} className="truncate text-xs font-medium text-foreground">
          {label}
        </label>
        <div className="flex shrink-0 items-center gap-1.5">
          <label htmlFor={inputId} className="sr-only">{label} value</label>
          <input
            id={inputId}
            type="text"
            inputMode={inputMode}
            disabled={disabled}
            value={draft}
            onChange={(event) => {
              const nextDraft = event.target.value;
              setDraft(nextDraft);
              if (isTemporaryInput(nextDraft)) return;
              const parsed = Number(nextDraft);
              if (Number.isFinite(parsed)) commit(parsed);
            }}
            onBlur={() => {
              if (isTemporaryInput(draft)) {
                setDraft(formatValue(cleanValue, step, precision));
                return;
              }
              const parsed = Number(draft);
              if (Number.isFinite(parsed)) commit(parsed);
              else setDraft(formatValue(cleanValue, step, precision));
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
              if (event.key === "Escape") {
                setDraft(formatValue(cleanValue, step, precision));
                event.currentTarget.blur();
              }
            }}
            className="h-8 w-16 rounded-md border border-white/10 bg-black/40 px-2 text-right font-mono text-xs text-primary outline-none transition focus:border-primary/70 focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50 sm:w-20"
          />
          {unit ? <span className="min-w-5 text-[0.68rem] text-muted-foreground">{unit}</span> : null}
        </div>
      </div>
      <input
        id={sliderId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={cleanValue}
        disabled={disabled}
        onChange={(event) => commit(Number(event.target.value))}
        className="h-1.5 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
        aria-label={label}
      />
      <div className="flex items-center justify-between gap-2 text-[0.62rem] leading-none text-muted-foreground">
        <span>{formatValue(min, step, precision)}{unit ? ` ${unit}` : ""}</span>
        {description ? <span className="hidden truncate text-center 2xl:inline">{description}</span> : null}
        <span>{formatValue(max, step, precision)}{unit ? ` ${unit}` : ""}</span>
      </div>
    </div>
  );
}
