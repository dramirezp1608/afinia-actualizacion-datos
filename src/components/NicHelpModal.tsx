"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface NicHelpModalProps {
  open: boolean;
  onClose: () => void;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function NicHelpModal({ open, onClose }: NicHelpModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#002D4B]/45 backdrop-blur-sm animate-step"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nic-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-3xl bg-white/95 backdrop-blur-xl border border-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Simple Header */}
        <div className="flex items-center justify-between border-b border-[#E3EFF8] px-5 py-4">
          <h3
            id="nic-modal-title"
            className="font-display text-base sm:text-lg font-bold text-[#00456F]"
          >
            Aquí encuentras tu NIC
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#5A7184] hover:bg-[#EEF6FC] hover:text-[#00456F] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Real Afinia Bill Image with Red Box highlighting NIC */}
        <div className="p-4 sm:p-5 bg-[#F4F9FD]">
          <div className="relative w-full overflow-hidden rounded-2xl border border-[#CFE4F2] bg-white shadow-sm">
            <img
              src={`${BASE_PATH}/images/factura-afinia.jpg`}
              alt="Ejemplo de factura Afinia indicando la ubicación del NIC"
              className="block w-full h-auto select-none"
            />
            {/* Red highlight box precisely framing the NIC area in the top-right */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[2.5%] right-[0.8%] w-[33.5%] h-[10%] rounded-lg border-[3px] border-[#E02424] bg-[#E02424]/10 shadow-[0_0_0_4px_rgba(224,36,36,0.22)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
