import React from 'react';

interface RangeControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  hint?: string;
  onChange: (val: number) => void;
}

export const RangeControl: React.FC<RangeControlProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  hint,
  onChange,
}) => {
  return (
    <div className="py-2.5 border-b border-white/6 last:border-b-0">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-sm font-medium text-zinc-200 leading-tight">{label}</span>
        <span className="font-mono-tabular text-xs font-semibold text-zinc-100 shrink-0">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full uzdoom-slider min-h-[28px]"
      />
      {hint && <p className="mt-1 text-xs text-zinc-400 leading-snug">{hint}</p>}
    </div>
  );
};

interface ToggleControlProps {
  label: string;
  checked: boolean;
  hint?: string;
  onChange: (val: boolean) => void;
}

export const ToggleControl: React.FC<ToggleControlProps> = ({
  label,
  checked,
  hint,
  onChange,
}) => {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full min-h-[48px] py-2.5 flex items-center justify-between gap-4 text-left border-b border-white/6 last:border-b-0 focus-visible:outline-2 focus-visible:outline-red-500"
      aria-pressed={checked}
    >
      <div className="min-w-0">
        <div className="text-sm font-medium text-zinc-200 leading-tight">{label}</div>
        {hint && <div className="mt-0.5 text-xs text-zinc-400 leading-snug">{hint}</div>}
      </div>
      <span
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
          checked
            ? 'bg-red-600 border-red-500'
            : 'bg-zinc-800 border-white/15'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
};

interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface SelectControlProps<T extends string | number> {
  label: string;
  value: T;
  options: Array<SelectOption<T>>;
  hint?: string;
  onChange: (val: T) => void;
}

export function SelectControl<T extends string | number>({
  label,
  value,
  options,
  hint,
  onChange,
}: SelectControlProps<T>) {
  return (
    <div className="py-2.5 border-b border-white/6 last:border-b-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <label className="text-sm font-medium text-zinc-200">{label}</label>
        <select
          value={String(value)}
          onChange={(e) => {
            const matched = options.find((o) => String(o.value) === e.target.value);
            if (matched) onChange(matched.value);
          }}
          className="min-h-[44px] px-3 py-2 rounded-xl bg-[#161a24] border border-white/15 text-sm text-zinc-100 focus-visible:outline-2 focus-visible:outline-red-500"
        >
          {options.map((opt) => (
            <option key={String(opt.value)} value={String(opt.value)}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      {hint && <p className="mt-1 text-xs text-zinc-400 leading-snug">{hint}</p>}
    </div>
  );
}

interface TextControlProps {
  label: string;
  value: string;
  placeholder?: string;
  hint?: string;
  onChange: (val: string) => void;
}

export const TextControl: React.FC<TextControlProps> = ({
  label,
  value,
  placeholder,
  hint,
  onChange,
}) => {
  return (
    <div className="py-2.5 border-b border-white/6 last:border-b-0">
      <label className="block text-sm font-medium text-zinc-200 mb-1.5">{label}</label>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#161a24] border border-white/15 text-sm text-zinc-100 font-mono-tabular focus-visible:outline-2 focus-visible:outline-red-500"
      />
      {hint && <p className="mt-1 text-xs text-zinc-400 leading-snug">{hint}</p>}
    </div>
  );
};
