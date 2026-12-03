"use client";

import { useEffect, useRef } from "react";

type Props = {
  value: string;
  onChange: (v: string) => void;
  /** 6 hane tamamlanınca bir kez çağrılır. */
  onComplete?: (v: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  id?: string;
};

const LEN = 6;

/** Tek gerçek input (SMS otomatik doldurma ve yapıştırma için) + 6 görsel kutu. */
export function CodeInput({ value, onChange, onComplete, disabled, invalid, autoFocus = true, id = "code" }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  function handle(raw: string) {
    const v = raw.replace(/\D/g, "").slice(0, LEN);
    onChange(v);
    if (v.length === LEN) onComplete?.(v);
  }

  const active = Math.min(value.length, LEN - 1);
  return (
    <div className="relative" onClick={() => ref.current?.focus()}>
      <div className="flex justify-between gap-2" aria-hidden>
        {Array.from({ length: LEN }, (_, i) => (
          <div
            key={i}
            className={`flex h-14 w-full items-center justify-center rounded-xl border bg-white text-2xl font-semibold ${
              invalid ? "border-red-500" : i === active && !disabled ? "border-brand ring-2 ring-brand/30" : "border-ink/15"
            }`}
          >
            {value[i] ?? ""}
          </div>
        ))}
      </div>
      <input
        ref={ref}
        id={id}
        aria-label="6 haneli doğrulama kodu"
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={LEN}
        value={value}
        disabled={disabled}
        onChange={(e) => handle(e.target.value)}
        onPaste={(e) => {
          e.preventDefault();
          handle(e.clipboardData.getData("text"));
        }}
      />
    </div>
  );
}
