"use client";

export function SliderControl({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <label htmlFor={id} className="grid gap-2">
      <span className="flex items-center justify-between gap-3 text-sm font-medium">
        <span>{label}</span>
        <span className="rounded-md border border-white/10 bg-black/30 px-2 py-1 font-mono text-xs text-primary">
          {Number(value).toFixed(step < 1 ? 2 : 0)}
          {unit}
        </span>
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full cursor-pointer accent-primary"
      />
    </label>
  );
}
