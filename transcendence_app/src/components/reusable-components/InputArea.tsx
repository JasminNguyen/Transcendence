"use client";

export type InputAreaProps = {
  label: string;
  id: string;
  placeholder?: string;
  required?: boolean;
  rows?: number;
  maxLength?: number;
  className?: string;
  defaultValue?: string;
};

export function InputArea({
  label,
  id,
  placeholder,
  required = false,
  rows,
  maxLength,
  className,
  defaultValue,
}: InputAreaProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <textarea
        id={id}
        name={id}
        placeholder={placeholder}
        required={required}
        rows={rows}
        maxLength={maxLength}
        defaultValue={defaultValue}
        className={
          className ??
          "w-full rounded-xl border border-blue-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-slate-200"
        }
      />
    </div>
  );
}
