import type {
  ContractValidationResponse,
  CtaProfileVariant,
  OtpChannel,
  OtpSendResponse,
  OtpVerifyResponse,
  RegistrationPayload,
  RegistrationResponse,
} from "@/types/registration";

/**
 * Simulación cliente usada únicamente en despliegues estáticos de vista previa
 * (como GitHub Pages con NEXT_PUBLIC_STATIC_DEMO=true), donde no existe backend.
 * En local y en Azure se consumen siempre los endpoints de servidor (/api/...).
 */

export function staticValidateNic(nic: string): ContractValidationResponse {
  const cleanNic = nic.replace(/\D/g, "");

  if (cleanNic === "1234567") {
    return {
      valid: false,
      nic: cleanNic,
      status: "limit_reached",
      message:
        "Este NIC ya alcanzó el límite máximo de 2 registros permitidos en la campaña.",
      registrationsUsed: 2,
      registrationsLimit: 2,
      source: "mock",
    };
  }

  if (cleanNic === "0000000") {
    return {
      valid: false,
      nic: cleanNic,
      status: "not_found",
      message:
        "No encontramos un contrato activo con este NIC. Verifica el número en tu factura.",
      registrationsUsed: 0,
      registrationsLimit: 2,
      source: "mock",
    };
  }

  return {
    valid: true,
    nic: cleanNic,
    status: "active",
    message:
      cleanNic === "7777777"
        ? "Contrato verificado · Cupo disponible (1 de 2 registros usados)"
        : "Contrato verificado · Activo para actualización",
    registrationsUsed: cleanNic === "7777777" ? 1 : 0,
    registrationsLimit: 2,
    contractSummary: {
      addressMasked: "CLL 45 # 18 - ** · Caribe",
      city: "Cartagena",
      profileVariant: "pse",
      balanceFormatted: "$86.400",
    },
    source: "mock",
  };
}

export function staticSendOtp(
  channel: OtpChannel,
  destination: string
): OtpSendResponse {
  const destinationMasked =
    channel === "sms"
      ? `+57 ${destination.slice(0, 3)} *** ${destination.slice(-4)}`
      : destination.replace(/^(.{2}).*(@.*)$/, "$1***$2");

  return {
    sent: true,
    channel,
    destinationMasked,
    expiresInSeconds: 300,
    resendAfterSeconds: 30,
    demoCode: "123456",
    message: `Código enviado a ${destinationMasked}.`,
    source: "mock",
  };
}

export function staticVerifyOtp(
  channel: OtpChannel,
  code: string
): OtpVerifyResponse {
  if (code.replace(/\D/g, "") !== "123456") {
    return {
      verified: false,
      channel,
      message: "El código ingresado no es correcto. Usa 123456 en vista previa.",
      source: "mock",
    };
  }
  return {
    verified: true,
    channel,
    message: "Verificado correctamente.",
    verificationToken: `static-${channel}-${Date.now()}`,
    source: "mock",
  };
}

export function staticSubmitRegistration(
  payload: RegistrationPayload
): RegistrationResponse {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let hash = 7;
  const seed = `${payload.nic}${payload.documentNumber}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 1000000;
  }
  let suffix = "";
  for (let i = 0; i < 5; i++) {
    suffix += chars[(hash + i * 13) % chars.length];
  }
  const referralCode = `AFN-${suffix}`;
  const variantMap: Record<string, CtaProfileVariant> = {
    "5555555": "acuerdo",
    "3333333": "energia",
    "4444444": "factura",
  };

  return {
    success: true,
    registrationId: `RIDE-${Date.now().toString(36).toUpperCase()}`,
    pointsAwarded: 50,
    referralCode,
    referralUrl: `https://afinia.co/registro?ref=${referralCode}`,
    profileVariant: variantMap[payload.nic] ?? "pse",
    balanceFormatted: "$86.400",
    paymentPortalUrl: "https://www.afinia.com.co/paga-tu-factura",
    message: "Registro completado correctamente.",
    source: "mock",
  };
}
