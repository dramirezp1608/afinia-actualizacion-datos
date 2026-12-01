import React from "react";
import { AfiniaLogo } from "@/components/AfiniaLogo";
import { LandingInfo } from "@/components/LandingInfo";
import { RegistrationWizard } from "@/components/RegistrationWizard";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <main className="flex-1 mx-auto w-full max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-8 sm:pb-14">
        {/* Top-left Afinia Logo (mobile-first sizing) */}
        <div className="mb-4 sm:mb-7">
          <AfiniaLogo size="lg" />
        </div>

        {/* Full-width Title above the two columns */}
        <div className="mb-5 sm:mb-8">
          <h1
            className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.14] tracking-tight"
            style={{ color: "var(--azul-tinta)" }}
          >
            Actualiza tus datos y{" "}
            <span style={{ color: "var(--azul)" }}>gana con Afinia</span>
          </h1>
          <p className="mt-2 text-[0.84rem] sm:text-base leading-relaxed text-[#526B7E]">
            Participa en nuestra campaña, acumula puntos y disfruta beneficios
            exclusivos al mantener tu información al día.
          </p>
        </div>

        {/* Mobile-first: Form appears first on mobile; equal 50/50 side-by-side on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 lg:gap-8 items-stretch">
          <div className="order-1 lg:order-2 flex min-w-0">
            <RegistrationWizard />
          </div>
          <div className="order-2 lg:order-1 flex min-w-0">
            <LandingInfo />
          </div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="py-5">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B8194] text-center sm:text-left">
          <p>
            © {new Date().getFullYear()} Afinia · Grupo EPM. Todos los derechos
            reservados.
          </p>
          <p>
            Línea de atención{" "}
            <a
              href="tel:6056502120"
              className="font-semibold text-[#005B98] hover:underline"
            >
              6056502120
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
