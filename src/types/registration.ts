export type RoleType = "propietario" | "arrendatario";
export type DocumentType = "CC" | "CE" | "NIT" | "TI" | "PAS";
export type OtpChannel = "sms" | "email";
export type CtaProfileVariant = "pse" | "acuerdo" | "energia" | "factura";

export interface ContractValidationResponse {
  valid: boolean;
  nic: string;
  status: "active" | "limit_reached" | "not_found";
  message: string;
  registrationsUsed: number;
  registrationsLimit: number;
  contractSummary?: {
    addressMasked: string;
    city: string;
    profileVariant: CtaProfileVariant;
    balanceFormatted?: string;
  };
  source: "mock" | "dataverse";
}

export interface OtpSendResponse {
  sent: boolean;
  channel: OtpChannel;
  destinationMasked: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  demoCode?: string;
  message: string;
  source: "mock" | "otp_api";
}

export interface OtpVerifyResponse {
  verified: boolean;
  channel: OtpChannel;
  message: string;
  verificationToken?: string;
  source: "mock" | "otp_api";
}

export interface RegistrationPayload {
  nic: string;
  role: RoleType;
  documentType: DocumentType;
  documentNumber: string;
  fullName: string;
  phone: string;
  phoneVerificationToken: string;
  email: string;
  emailVerificationToken: string;
  referralCode?: string;
  consents: {
    privacyPolicy: boolean;
    termsAndConditions: boolean;
  };
}

export interface LatestBillInfo {
  nic: string;
  amountFormatted: string;
  dueDate?: string;
  paymentPortalUrl: string;
  source: "mock" | "billing_api";
}

export interface RegistrationResponse {
  success: boolean;
  /** Código/ID del registro retornado directamente por Dataverse */
  registrationId: string;
  pointsAwarded: number;
  referralCode: string;
  referralUrl: string;
  profileVariant: CtaProfileVariant;
  balanceFormatted?: string;
  paymentPortalUrl: string;
  message: string;
  source: "mock" | "dataverse";
}
