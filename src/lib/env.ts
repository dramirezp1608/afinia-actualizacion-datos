export type AppEnvironment = "mock" | "dev" | "qa" | "prod";

export interface DataverseConfig {
  url: string;
  tenantId: string;
  clientId: string;
  clientSecret: string;
  contractsEntity: string;
  registrationsEntity: string;
}

export interface OtpApiConfig {
  baseUrl: string;
  authType: "bearer" | "api_key" | "basic";
  apiKey: string;
  smsEndpoint: string;
  emailEndpoint: string;
  verifyEndpoint: string;
}

export interface BillingConfig {
  baseUrl: string;
  latestBillEndpoint: string;
  paymentPortalUrl: string;
}

export interface SecurityConfig {
  allowedOrigins: string[];
  captchaProvider: "none" | "turnstile" | "recaptcha";
  captchaSecretKey: string;
}

export interface AppEnvConfig {
  env: AppEnvironment;
  isMock: boolean;
  dataverse: DataverseConfig;
  otp: OtpApiConfig;
  billing: BillingConfig;
  security: SecurityConfig;
}

const VALID_ENVS: readonly AppEnvironment[] = ["mock", "dev", "qa", "prod"];

function resolveAppEnv(): AppEnvironment {
  const raw = (process.env.APP_ENV ?? "mock").trim().toLowerCase();
  if (VALID_ENVS.includes(raw as AppEnvironment)) {
    return raw as AppEnvironment;
  }
  return "mock";
}

/**
 * Lee primero la variable específica del entorno activo (ej. DEV_DATAVERSE_URL, QA_DATAVERSE_URL, PROD_DATAVERSE_URL)
 * y, si no existe, hace fallback a la variable genérica (ej. DATAVERSE_URL).
 * Esto permite usar un único archivo de configuración con APP_ENV o Application Settings por slot en Azure.
 */
function readEnvVar(env: AppEnvironment, key: string, fallback = ""): string {
  const prefix = env.toUpperCase();
  return process.env[`${prefix}_${key}`] ?? process.env[key] ?? fallback;
}

export function getEnvConfig(): AppEnvConfig {
  const env = resolveAppEnv();

  const allowedOriginsRaw = readEnvVar(
    env,
    "ALLOWED_ORIGINS",
    "http://localhost:3000"
  );

  const rawCaptcha = readEnvVar(env, "CAPTCHA_PROVIDER", "none").toLowerCase();
  const captchaProvider: SecurityConfig["captchaProvider"] =
    rawCaptcha === "turnstile" || rawCaptcha === "recaptcha"
      ? rawCaptcha
      : "none";

  const rawOtpAuth = readEnvVar(env, "OTP_API_AUTH_TYPE", "bearer").toLowerCase();
  const authType: OtpApiConfig["authType"] =
    rawOtpAuth === "api_key" || rawOtpAuth === "basic" ? rawOtpAuth : "bearer";

  return {
    env,
    isMock: env === "mock",
    dataverse: {
      url: readEnvVar(env, "DATAVERSE_URL"),
      tenantId: readEnvVar(env, "DATAVERSE_TENANT_ID"),
      clientId: readEnvVar(env, "DATAVERSE_CLIENT_ID"),
      clientSecret: readEnvVar(env, "DATAVERSE_CLIENT_SECRET"),
      contractsEntity: readEnvVar(
        env,
        "DATAVERSE_CONTRACTS_ENTITY",
        "afinia_contratos"
      ),
      registrationsEntity: readEnvVar(
        env,
        "DATAVERSE_REGISTRATIONS_ENTITY",
        "afinia_actualizaciondatos"
      ),
    },
    otp: {
      baseUrl: readEnvVar(env, "OTP_API_BASE_URL"),
      authType,
      apiKey: readEnvVar(env, "OTP_API_KEY"),
      smsEndpoint: readEnvVar(env, "OTP_SMS_ENDPOINT", "/otp/sms/send"),
      emailEndpoint: readEnvVar(env, "OTP_EMAIL_ENDPOINT", "/otp/email/send"),
      verifyEndpoint: readEnvVar(env, "OTP_VERIFY_ENDPOINT", "/otp/verify"),
    },
    billing: {
      baseUrl: readEnvVar(env, "BILLING_API_BASE_URL"),
      latestBillEndpoint: readEnvVar(
        env,
        "BILLING_LATEST_ENDPOINT",
        "/facturas/ultima"
      ),
      paymentPortalUrl: readEnvVar(
        env,
        "PAYMENT_PORTAL_URL",
        "https://www.afinia.com.co/paga-tu-factura"
      ),
    },
    security: {
      allowedOrigins: allowedOriginsRaw
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean),
      captchaProvider,
      captchaSecretKey: readEnvVar(env, "CAPTCHA_SECRET_KEY"),
    },
  };
}
