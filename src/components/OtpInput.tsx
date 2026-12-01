"use client";

import React, { useRef } from "react";

interface OtpInputProps {
  value: string;
  onChange: (val: string) => void;
  onComplete?: (val: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  ariaLabelPrefix: string;
}

export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  hasError = false,
  ariaLabelPrefix,
}: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  const updateAt = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = digits.slice();
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6);
      onChange(pasted);
      const focusIdx = Math.min(pasted.length, 5);
      inputsRef.current[focusIdx]?.focus();
      if (pasted.length === 6) onComplete?.(pasted);
      return;
    }

    const next = digits.slice();
    next[index] = clean;
    const joined = next.join("");
    onChange(joined);

    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
    if (joined.length === 6 && !next.includes("")) {
      onComplete?.(joined);
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={6}
          disabled={disabled}
          aria-label={`${ariaLabelPrefix} dígito ${index + 1}`}
          value={digit}
          onChange={(e) => updateAt(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onFocus={(e) => e.target.select()}
          className={`h-11 sm:h-12 w-full rounded-xl border text-center font-display text-lg font-bold transition-all focus:outline-none ${
            hasError
              ? "border-[#D64545] bg-[#FFF7F7] text-[#D64545]"
              : digit
                ? "border-[#0077C8] bg-[#F2F8FC] text-[#00456F]"
                : "border-[#CFE4F2] bg-white text-[#00456F]"
          } focus:border-[#0077C8] focus:ring-4 focus:ring-[#0077C8]/15 disabled:opacity-60`}
        />
      ))}
    </div>
  );
}
