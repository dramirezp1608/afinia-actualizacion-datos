import React from "react";

const RIDE_STEPS = [
  {
    letter: "R",
    accent: "#4EC3E0",
    title: "Registra tus datos",
    description: "Valida tu contrato NIC y actualiza tu celular y correo.",
  },
  {
    letter: "I",
    accent: "#A1C842",
    title: "Ingresa a nuestros canales",
    description:
      "Gestiona trámites y reportes desde WhatsApp ALIX y oficina virtual.",
  },
  {
    letter: "D",
    accent: "#F68D2E",
    title: "Decide ser virtual",
    description:
      "Recibe tu factura digital, alertas y paga en línea sin filas.",
  },
  {
    letter: "E",
    accent: "#0077C8",
    title: "Empieza a sumar",
    description:
      "Acumula puntos al completar tu registro y al referir amigos.",
  },
];

export function LandingInfo() {
  return (
    <section className="afinia-card rounded-3xl w-full h-full flex flex-col px-5 py-6 sm:px-8 sm:py-8">
      <div className="mb-4 pb-4 border-b border-[#0077C8]/10">
        <p className="font-display text-xs font-bold uppercase tracking-wider text-[#0077C8]">
          Cómo funciona
        </p>
        <h2
          className="font-display text-lg sm:text-xl font-bold leading-snug mt-0.5"
          style={{ color: "var(--azul-tinta)" }}
        >
          Tu camino con RIDE Afinia
        </h2>
      </div>

      <ol className="flex-1 flex flex-col justify-between divide-y divide-[#0077C8]/10">
        {RIDE_STEPS.map((item) => (
          <li
            key={item.letter}
            className="flex flex-1 items-center gap-5 py-4 first:pt-2 last:pb-2"
          >
            <span
              className="font-display text-3xl sm:text-[2rem] font-bold leading-none w-8 shrink-0 tracking-tight"
              style={{ color: item.accent }}
            >
              {item.letter}
            </span>
            <div className="min-w-0">
              <h3
                className="font-display text-base font-bold leading-snug"
                style={{ color: "var(--azul-tinta)" }}
              >
                {item.title}
              </h3>
              <p className="mt-1 text-xs sm:text-[0.84rem] leading-relaxed text-[#5A7184]">
                {item.description}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
