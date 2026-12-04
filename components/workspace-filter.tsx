"use client";

import { useId } from "react";

type Option<T extends string> = { value: T; label: string; count?: number };

export function WorkspaceFilter<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: readonly [Option<T>, Option<T>];
  value: T;
  onChange: (value: T) => void;
}) {
  const group = useId();
  return (
    <fieldset className="workspace-filter relative isolate inline-grid w-fit grid-cols-2 rounded-lg bg-muted p-1">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden="true" data-second={value === options[1].value} className="filter-indicator" />
      {options.map((option) => (
        <label key={option.value} className="relative flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md px-3 text-sm has-checked:font-semibold has-focus-visible:outline-2">
          <input type="radio" name={group} value={option.value} checked={value === option.value}
            onChange={() => onChange(option.value)} className="sr-only" />
          {option.label}
          {option.count !== undefined && <span className="text-xs tabular-nums">{option.count}</span>}
        </label>
      ))}
    </fieldset>
  );
}
