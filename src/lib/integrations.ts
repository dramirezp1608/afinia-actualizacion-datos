import { getEnvConfig } from "@/lib/env";
import type {
  ContractValidationResponse,
  CtaProfileVariant,
  LatestBillInfo,
  OtpChannel,
  OtpSendResponse,
  OtpVerifyResponse,
  RegistrationPayload,
  RegistrationResponse,
} from "@/types/registration";

/**
 * Capa de integración con Microsoft Dataverse y API de OTP.
 * Lee el entorno activo (mock | dev | qa | prod) desde src/lib/env.ts.
 */

export async function validateContractNic(
  nic: string
): Promise<ContractValidationResponse> {
  const config = getEnvConfig();
  const cleanNic = nic.replace(/\D/g, "");

  if (cleanNic.length !== 7) {
    return {
      valid: false,
      nic: cleanNic,
      status: "not_found",
      message: "El NIC debe tener exactamente 7 dígitos numéricos.",
      registrationsUsed: 0,
      registrationsLimit: 2,
      source: config.isMock ? "mock" : "dataverse",
    };
  }

  if (!config.isMock) {
    // TODO: Implementar autenticación OAuth2 Client Credentials con config.dataverse
    // (tenantId, clientId, clientSecret, url, contractsEntity)
    throw new Error(
      `Integración con Dataverse (${config.env}) pendiente de credenciales y esquema de tabla.`
    );
  }

  // Simulación fiel al artifact de RIDE Afinia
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

  const profileMap: Record<string, { variant: CtaProfileVariant; balance?: string }> = {
    "7777777": { variant: "pse", balance: "$86.400" },
    "5555555": { variant: "acuerdo", balance: "$245.000" },
    "3333333": { variant: "energia" },
    "4444444": { variant: "factura" },
  };

  const matched = profileMap[cleanNic] ?? { variant: "pse", balance: "$86.400" };
  const used = cleanNic === "7777777" ? 1 : 0;

  return {
    valid: true,
    nic: cleanNic,
    status: "active",
    message:
      cleanNic === "7777777"
        ? "Contrato verificado · Cupo disponible (1 de 2 registros usados)"
        : "Contrato verificado · Activo para actualización",
    registrationsUsed: used,
    registrationsLimit: 2,
    contractSummary: {
      addressMasked: "CLL 45 # 18 - ** · Caribe",
      city: "Cartagena",
      profileVariant: matched.variant,
      balanceFormatted: matched.balance,
    },
    source: "mock",
  };
}

export async function sendOtpCode(
  channel: OtpChannel,
  destination: string
): Promise<OtpSendResponse> {
  const config = getEnvConfig();
  if (!config.isMock) {
    // TODO: Conectar con config.otp.baseUrl + config.otp.smsEndpoint / emailEndpoint
    throw new Error(
      `Integración con API de OTP (${config.env}) pendiente de configuración.`
    );
  }

  const destinationMasked =
    channel === "sms"
      ? `+57 ${destination.slice(0, 3)} *** ${destination.slice(-4)}`
      : maskEmail(destination);

  return {
    sent: true,
    channel,
    destinationMasked,
    expiresInSeconds: 300,
    resendAfterSeconds: 30,
    demoCode: "123456",
    message:
      channel === "sms"
        ? `Enviamos un código de 6 dígitos por SMS a ${destinationMasked}.`
        : `Enviamos un código de 6 dígitos a ${destinationMasked}.`,
    source: "mock",
  };
}

export async function verifyOtpCode(
  channel: OtpChannel,
  destination: string,
  code: string
): Promise<OtpVerifyResponse> {
  const config = getEnvConfig();
  if (!config.isMock) {
    // TODO: Conectar con config.otp.baseUrl + config.otp.verifyEndpoint
    throw new Error(
      `Integración con API de verificación OTP (${config.env}) pendiente de configuración.`
    );
  }

  const cleanCode = code.replace(/\D/g, "");
  if (cleanCode !== "123456") {
    return {
      verified: false,
      channel,
      message: "El código ingresado no es correcto. En modo local usa 123456.",
      source: "mock",
    };
  }

  const token = Buffer.from(`${channel}:${destination}:${Date.now()}`).toString(
    "base64url"
  );

  return {
    verified: true,
    channel,
    message:
      channel === "sms"
        ? "Celular verificado correctamente."
        : "Correo electrónico verificado correctamente.",
    verificationToken: token,
    source: "mock",
  };
}

/**
 * Consulta la última factura del NIC para mostrar el saldo real
 * y enlazar directamente al portal de pagos PSE de Afinia.
 */
export async function getLatestBillByNic(nic: string): Promise<LatestBillInfo> {
  const config = getEnvConfig();

  if (!config.isMock && config.billing.baseUrl) {
    // TODO: Consultar config.billing.baseUrl + config.billing.latestBillEndpoint?nic=...
    throw new Error(
      `Integración de última factura (${config.env}) pendiente de configuración.`
    );
  }

  return {
    nic,
    amountFormatted: "$86.400",
    paymentPortalUrl: config.billing.paymentPortalUrl,
    source: "mock",
  };
}

export async function submitRegistration(
  payload: RegistrationPayload
): Promise<RegistrationResponse> {
  const config = getEnvConfig();
  if (!config.isMock) {
    // TODO: Enviar registro completado directamente a Dataverse (config.dataverse.registrationsEntity)
    // y usar el ID de registro retornado por Dataverse como registrationId.
    throw new Error(
      `Integración con Dataverse (${config.env}) para escritura pendiente de configuración.`
    );
  }

  const codeSuffix = generateReferralSuffix(payload.nic, payload.documentNumber);
  const referralCode = `AFN-${codeSuffix}`;
  const latestBill = await getLatestBillByNic(payload.nic);

  const variantByNic: Record<string, { variant: CtaProfileVariant; balance?: string }> = {
    "7777777": { variant: "pse", balance: latestBill.amountFormatted },
    "5555555": { variant: "acuerdo", balance: "$245.000" },
    "3333333": { variant: "energia" },
    "4444444": { variant: "factura" },
  };

  const selected = variantByNic[payload.nic] ?? {
    variant: "pse",
    balance: latestBill.amountFormatted,
  };

  return {
    success: true,
    // En producción, este ID será el código retornado directamente por Dataverse al crear el registro.
    registrationId: `RIDE-${Date.now().toString(36).toUpperCase()}`,
    pointsAwarded: 50,
    referralCode,
    referralUrl: `https://afinia.co/registro?ref=${referralCode}`,
    profileVariant: selected.variant,
    balanceFormatted: selected.balance,
    paymentPortalUrl: latestBill.paymentPortalUrl,
    message: "Registro completado y actualizado correctamente.",
    source: "mock",
  };
}

function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!user || !domain) return email;
  const visible = user.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(2, user.length - 2))}@${domain}`;
}

function generateReferralSuffix(nic: string, doc: string): string {
  const seed = `${nic}${doc}`;
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let hash = 7;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 1000000;
  }
  let out = "";
  for (let i = 0; i < 5; i++) {
    out += chars[(hash + i * 13) % chars.length];
  }
  return out;
}
