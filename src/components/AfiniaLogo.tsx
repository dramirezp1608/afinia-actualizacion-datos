import React from "react";

interface AfiniaLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Logotipo oficial de Afinia · Grupo EPM.
 */
export function AfiniaLogo({ size = "md", className = "" }: AfiniaLogoProps) {
  const heightClass =
    size === "sm" ? "h-9 sm:h-10" : size === "lg" ? "h-14 sm:h-16" : "h-12";

  return (
    <img
      src={`${BASE_PATH}/images/afinia-logo.png`}
      alt="Afinia · Grupo EPM"
      className={`${heightClass} w-auto object-contain select-none ${className}`}
    />
  );
}
