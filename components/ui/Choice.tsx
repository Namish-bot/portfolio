"use client";

/** A row of buttons where one is always on. */
export function Choice<T extends string | number>({
  label, options, value, onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className="border-2 border-accent px-4 py-2.5 font-semibold transition-colors duration-200 aria-pressed:bg-accent aria-pressed:text-on-accent"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
