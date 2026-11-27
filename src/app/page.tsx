import React from "react";
import { AfiniaLogo } from "@/components/AfiniaLogo";
import { LandingInfo } from "@/components/LandingInfo";
import { RegistrationWizard } from "@/components/RegistrationWizard";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-10 sm:pb-14">
        {/* Top-left Afinia Logo (no header bar) */}
        <div className="mb-6 sm:mb-8">
          <AfiniaLogo size="lg" />
        </div>

        {/* Full-width Title above the two equal columns */}
        <div className="mb-7 sm:mb-9">
          <h1
            className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.12] tracking-tight"
            style={{ color: "var(--azul-tinta)" }}
          >
            Actualiza tus datos y{" "}
            <span style={{ color: "var(--azul)" }}>gana con Afinia</span>
          </h1>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#526B7E]">
            Participa en nuestra campaña, acumula puntos y disfruta beneficios
            exclusivos al mantener tu información al día.
          </p>
        </div>

        {/* Two Equal-Sized Columns (same width & same height on desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          <LandingInfo />
          <RegistrationWizard />
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="py-5">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B8194]">
          <p>
            © {new Date().getFullYear()} Afinia · Grupo EPM. Todos los derechos
            reservados.
          </p>
          <p>Línea de atención 115</p>
        </div>
      </footer>
    </div>
  );
}
