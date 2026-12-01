"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileCheck2,
  Gift,
  Home,
  Info,
  KeyRound,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import { OtpInput } from "./OtpInput";
import { NicHelpModal } from "./NicHelpModal";
import {
  staticSendOtp,
  staticSubmitRegistration,
  staticValidateNic,
  staticVerifyOtp,
} from "@/lib/staticDemo";

const IS_STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_DEMO === "true";
const PRIVACY_POLICY_URL =
  process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL ||
  "https://www.afinia.com.co/politica-de-tratamiento-de-datos";
const RIDE_TERMS_URL =
  process.env.NEXT_PUBLIC_RIDE_TERMS_URL ||
  "https://www.afinia.com.co/terminos-y-condiciones-ride";
const POINTS_PORTAL_URL =
  process.env.NEXT_PUBLIC_POINTS_PORTAL_URL || "https://www.afinia.com.co/";
import type {
  ContractValidationResponse,
  CtaProfileVariant,
  DocumentType,
  RegistrationResponse,
  RoleType,
} from "@/types/registration";

const STEPS = [
  { id: 1, shortLabel: "Contrato y datos" },
  { id: 2, shortLabel: "Verificación OTP" },
  { id: 3, shortLabel: "Autorizaciones" },
] as const;

const DOCUMENT_TYPES: Array<{ value: DocumentType; label: string }> = [
  { value: "CC", label: "CC · Cédula" },
  { value: "CE", label: "CE · Extranjería" },
  { value: "NIT", label: "NIT · Empresa" },
  { value: "TI", label: "TI · Tarjeta Id." },
  { value: "PAS", label: "PAS · Pasaporte" },
];

const REFERRAL_REGEX = /^AFN-[A-Z0-9]{5}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FULL_NAME_REGEX =
  /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}(?:\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{1,})*\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}$/;
const DOC_NUMERIC_REGEX = /^\d{5,12}$/;
const DOC_PASSPORT_REGEX = /^[A-Z0-9]{5,15}$/;

function formatProperName(raw: string): string {
  return raw
    .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]/g, "")
    .replace(/^\s+/, "")
    .replace(/\s{2,}/g, " ")
    .toLowerCase()
    .replace(
      /(^|\s)([a-z\u00e0-\u00ff])/gi,
      (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`
    );
}

function sanitizeDocumentNumber(raw: string, type: DocumentType): string {
  if (type === "PAS") {
    return raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 15);
  }
  return raw.replace(/[^0-9]/g, "").slice(0, 12);
}

interface OtpState {
  sent: boolean;
  sending: boolean;
  verifying: boolean;
  verified: boolean;
  code: string;
  token: string;
  maskedTarget: string;
  cooldown: number;
  error: string;
  demoHint: string;
}

const INITIAL_OTP: OtpState = {
  sent: false,
  sending: false,
  verifying: false,
  verified: false,
  code: "",
  token: "",
  maskedTarget: "",
  cooldown: 0,
  error: "",
  demoHint: "",
};

export function RegistrationWizard() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [nicHelpOpen, setNicHelpOpen] = useState(false);
  const [step1Attempted, setStep1Attempted] = useState(false);

  // Step 1 state
  const [nic, setNic] = useState("");
  const [nicChecking, setNicChecking] = useState(false);
  const [nicResult, setNicResult] = useState<ContractValidationResponse | null>(
    null
  );
  const [role, setRole] = useState<RoleType | "">("");
  const [documentType, setDocumentType] = useState<DocumentType>("CC");
  const [documentNumber, setDocumentNumber] = useState("");
  const [fullName, setFullName] = useState("");

  // Step 2 state
  const [phone, setPhone] = useState("");
  const [smsOtp, setSmsOtp] = useState<OtpState>(INITIAL_OTP);
  const [email, setEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState<OtpState>(INITIAL_OTP);

  // Step 3 state
  const [hasReferral, setHasReferral] = useState<boolean>(false);
  const [referralCode, setReferralCode] = useState("");
  const [referralFromUrl, setReferralFromUrl] = useState(false);
  const [c1Privacy, setC1Privacy] = useState(false);
  const [c3Terms, setC3Terms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Step 4 (Confirmation) state
  const [result, setResult] = useState<RegistrationResponse | null>(null);
  const [copied, setCopied] = useState(false);

  // Detectar parámetro ?ref= en la URL para precargar el código de referido
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const refParam = (params.get("ref") ?? "").trim().toUpperCase().slice(0, 9);
    if (refParam) {
      setHasReferral(true);
      setReferralCode(refParam);
      setReferralFromUrl(true);
    }
  }, []);

  // Cooldown timers for SMS & Email OTP
  useEffect(() => {
    if (smsOtp.cooldown <= 0) return;
    const t = setTimeout(() => {
      setSmsOtp((prev) => ({ ...prev, cooldown: Math.max(0, prev.cooldown - 1) }));
    }, 1000);
    return () => clearTimeout(t);
  }, [smsOtp.cooldown]);

  useEffect(() => {
    if (emailOtp.cooldown <= 0) return;
    const t = setTimeout(() => {
      setEmailOtp((prev) => ({
        ...prev,
        cooldown: Math.max(0, prev.cooldown - 1),
      }));
    }, 1000);
    return () => clearTimeout(t);
  }, [emailOtp.cooldown]);

  // Auto-validate NIC when 7 digits are reached
  const validateNic = async (nicValue: string) => {
    const clean = nicValue.replace(/\D/g, "");
    if (clean.length !== 7) {
      setNicResult(null);
      return;
    }

    setNicChecking(true);
    try {
      if (IS_STATIC_DEMO) {
        await new Promise((r) => setTimeout(r, 250));
        setNicResult(staticValidateNic(clean));
        return;
      }
      const res = await fetch("/api/contracts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nic: clean }),
      });
      const data = (await res.json()) as ContractValidationResponse;
      setNicResult(data);
    } catch {
      setNicResult({
        valid: false,
        nic: clean,
        status: "not_found",
        message: "Error de conexión al validar el contrato. Intenta de nuevo.",
        registrationsUsed: 0,
        registrationsLimit: 2,
        source: "mock",
      });
    } finally {
      setNicChecking(false);
    }
  };

  const handleNicChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 7);
    setNic(digits);
    if (digits.length === 7) {
      void validateNic(digits);
    } else {
      setNicResult(null);
    }
  };

  // Step 1 validation
  const isRoleSelected = role === "propietario" || role === "arrendatario";
  const isNameValid = FULL_NAME_REGEX.test(fullName.trim());
  const isDocValid =
    documentType === "PAS"
      ? DOC_PASSPORT_REGEX.test(documentNumber)
      : DOC_NUMERIC_REGEX.test(documentNumber);
  const canContinueStep1 = Boolean(
    nicResult?.valid && isRoleSelected && isDocValid && isNameValid && !nicChecking
  );

  const handleStep1Continue = () => {
    setStep1Attempted(true);
    if (canContinueStep1) {
      setStep(2);
    }
  };

  // Step 2 OTP handlers
  const isPhoneValid = /^3\d{9}$/.test(phone);
  const isEmailValid = EMAIL_REGEX.test(email.trim());

  const handleSendOtp = async (channel: "sms" | "email") => {
    const destination = channel === "sms" ? phone : email.trim();
    const setState = channel === "sms" ? setSmsOtp : setEmailOtp;

    setState((prev) => ({ ...prev, sending: true, error: "" }));
    try {
      const data = IS_STATIC_DEMO
        ? staticSendOtp(channel, destination)
        : await (async () => {
            const res = await fetch("/api/otp/send", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ channel, destination }),
            });
            const json = await res.json();
            return res.ok ? json : { ...json, sent: false };
          })();
      if (!data.sent) {
        setState((prev) => ({
          ...prev,
          sending: false,
          error: data.message || "No se pudo enviar el código.",
        }));
        return;
      }
      setState((prev) => ({
        ...prev,
        sent: true,
        sending: false,
        code: "",
        maskedTarget: data.destinationMasked,
        cooldown: data.resendAfterSeconds ?? 30,
        demoHint: data.demoCode ?? "",
        error: "",
      }));
    } catch {
      setState((prev) => ({
        ...prev,
        sending: false,
        error: "Error de red al enviar el código.",
      }));
    }
  };

  const handleVerifyOtp = async (
    channel: "sms" | "email",
    codeToVerify: string
  ) => {
    const destination = channel === "sms" ? phone : email.trim();
    const setState = channel === "sms" ? setSmsOtp : setEmailOtp;

    setState((prev) => ({ ...prev, verifying: true, error: "" }));
    try {
      const data = IS_STATIC_DEMO
        ? staticVerifyOtp(channel, codeToVerify)
        : await (async () => {
            const res = await fetch("/api/otp/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ channel, destination, code: codeToVerify }),
            });
            const json = await res.json();
            return res.ok ? json : { ...json, verified: false };
          })();
      if (!data.verified) {
        setState((prev) => ({
          ...prev,
          verifying: false,
          error: data.message || "Código incorrecto.",
        }));
        return;
      }
      setState((prev) => ({
        ...prev,
        verifying: false,
        verified: true,
        token: data.verificationToken || "verified",
        error: "",
      }));
    } catch {
      setState((prev) => ({
        ...prev,
        verifying: false,
        error: "Error al verificar el código.",
      }));
    }
  };

  const canContinueStep2 = smsOtp.verified && emailOtp.verified;

  // Step 3 validation
  const normalizedRef = referralCode.trim().toUpperCase();
  const isReferralValid = !hasReferral || REFERRAL_REGEX.test(normalizedRef);
  const canSubmit = isReferralValid && c1Privacy && c3Terms && !submitting;

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setSubmitError("");
    const payload = {
      nic,
      role: role as RoleType,
      documentType,
      documentNumber: documentNumber.trim(),
      fullName: fullName.trim(),
      phone,
      phoneVerificationToken: smsOtp.token,
      email: email.trim(),
      emailVerificationToken: emailOtp.token,
      referralCode: hasReferral && normalizedRef ? normalizedRef : undefined,
      consents: {
        privacyPolicy: c1Privacy,
        termsAndConditions: c3Terms,
      },
    };
    try {
      const data: RegistrationResponse = IS_STATIC_DEMO
        ? staticSubmitRegistration(payload)
        : await (async () => {
            const res = await fetch("/api/registrations", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            const json = (await res.json()) as RegistrationResponse;
            return res.ok ? json : { ...json, success: false };
          })();
      if (!data.success) {
        setSubmitError(data.message || "No fue posible completar el registro.");
        setSubmitting(false);
        return;
      }

      setResult(data);
      setStep(4);
    } catch {
      setSubmitError("Error de conexión al enviar tu solicitud.");
    } finally {
      setSubmitting(false);
    }
  };

  const shareReferralUrl = (() => {
    if (!result) return "";
    if (typeof window !== "undefined") {
      return `${window.location.origin}${window.location.pathname}?ref=${encodeURIComponent(result.referralCode)}`;
    }
    return result.referralUrl;
  })();

  const handleCopyReferral = async () => {
    if (!shareReferralUrl) return;
    try {
      await navigator.clipboard.writeText(shareReferralUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const progressPercent = step === 4 ? 100 : (step / 3) * 100;

  return (
    <div className="afinia-card rounded-3xl overflow-hidden w-full min-w-0 h-full flex flex-col">
      {/* Top Progress Header */}
      <div className="border-b border-[#CFE4F2]/60 bg-white/50 px-4 sm:px-7 pt-4 sm:pt-5 pb-3.5 sm:pb-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-wider text-[#0077C8]">
              {step === 4 ? "¡Completado!" : `Paso ${step} de 3`}
            </p>
            <h2
              className="font-display text-lg sm:text-xl font-bold leading-snug"
              style={{ color: "var(--azul-tinta)" }}
            >
              {step === 1 && "Tu contrato y datos personales"}
              {step === 2 && "Verifica tu celular y correo"}
              {step === 3 && "Referido y autorizaciones"}
              {step === 4 && "¡Listo! Ya estás participando"}
            </h2>
          </div>

          {step < 4 && (
            <span className="shrink-0 rounded-full bg-[#F2F8FC] border border-[#CFE4F2] px-3 py-1 font-display text-xs font-bold text-[#005B98]">
              {Math.round(progressPercent)}%
            </span>
          )}
        </div>

        {/* Stepper Bar */}
        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#E1F0FA]">
          <div
            className="h-full rounded-full transition-all duration-300 ease-out"
            style={{
              width: `${progressPercent}%`,
              background:
                step === 4
                  ? "var(--ok)"
                  : "linear-gradient(90deg, var(--azul) 0%, var(--sol-turquesa) 100%)",
            }}
          />
        </div>

        {/* Step pills */}
        {step < 4 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {STEPS.map((s) => {
              const isDone = step > s.id;
              const isActive = step === s.id;
              return (
                <div
                  key={s.id}
                  className={`flex items-center gap-1.5 text-[11px] font-semibold transition-colors ${
                    isActive
                      ? "text-[#0077C8]"
                      : isDone
                        ? "text-[#4B9E3A]"
                        : "text-[#8E9089]"
                  }`}
                >
                  <span
                    className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-bold ${
                      isActive
                        ? "bg-[#0077C8] text-white"
                        : isDone
                          ? "bg-[#4B9E3A] text-white"
                          : "bg-[#E1F0FA] text-[#6E8799]"
                    }`}
                  >
                    {isDone ? <Check className="h-3 w-3" /> : s.id}
                  </span>
                  <span className="truncate font-display">{s.shortLabel}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Form Content */}
      <div className="flex-1 p-4 sm:p-7">
        {/* ======================== PASO 1 ======================== */}
        {step === 1 && (
          <div className="animate-step space-y-5">
            {/* NIC Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5">
                  <label
                    htmlFor="nic"
                    className="text-sm font-bold text-[#00456F]"
                  >
                    Número de contrato (NIC) *
                  </label>
                  <button
                    type="button"
                    onClick={() => setNicHelpOpen(true)}
                    aria-label="¿Dónde encuentro mi NIC?"
                    title="¿Dónde encuentro mi NIC?"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#E1F0FA] text-[#0077C8] hover:bg-[#0077C8] hover:text-white transition-colors cursor-pointer"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="text-[11px] text-[#6B8194]">7 dígitos</span>
              </div>

              <div className="relative">
                <input
                  id="nic"
                  type="text"
                  inputMode="numeric"
                  maxLength={7}
                  value={nic}
                  onChange={(e) => handleNicChange(e.target.value)}
                  placeholder="Ingresa los 7 dígitos de tu NIC"
                  className={`afinia-input px-4 py-3 pr-11 font-semibold tracking-wider ${
                    nicResult
                      ? nicResult.valid
                        ? "afinia-input-ok"
                        : "afinia-input-error"
                      : ""
                  }`}
                />
                <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2">
                  {nicChecking && (
                    <Loader2 className="h-5 w-5 animate-spin text-[#0077C8]" />
                  )}
                  {!nicChecking && nicResult?.valid && (
                    <CheckCircle2 className="h-5 w-5 text-[#4B9E3A]" />
                  )}
                  {!nicChecking && nicResult && !nicResult.valid && (
                    <AlertCircle className="h-5 w-5 text-[#D64545]" />
                  )}
                </div>
              </div>

              {/* NIC Feedback */}
              {nicResult && (
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                    nicResult.valid
                      ? "bg-[#F3FAF1] border-[#BFE2B6] text-[#2F6E23]"
                      : "bg-[#FFF5F5] border-[#F3C0C0] text-[#B83232]"
                  }`}
                >
                  <p className="font-semibold">{nicResult.message}</p>
                  {nicResult.valid && nicResult.contractSummary && (
                    <p className="mt-0.5 text-[11px] opacity-85">
                      Predio: {nicResult.contractSummary.addressMasked} ·{" "}
                      {nicResult.contractSummary.city}
                    </p>
                  )}
                </div>
              )}
              {!nicResult && step1Attempted && nic.length < 7 && (
                <p className="text-xs text-[#D64545]">
                  Ingresa los 7 dígitos de tu NIC para validar el contrato.
                </p>
              )}
            </div>

            {/* Rol Propietario / Arrendatario */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[#00456F]">
                ¿Cuál es tu relación con el predio? *
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    id: "propietario" as const,
                    label: "Propietario",
                    icon: Home,
                  },
                  {
                    id: "arrendatario" as const,
                    label: "Arrendatario",
                    icon: KeyRound,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = role === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRole(opt.id)}
                      className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3.5 py-2.5 font-display text-sm font-bold transition-all cursor-pointer ${
                        active
                          ? "border-[#0077C8] bg-[#0077C8] text-white shadow-sm"
                          : "border-[#CFE4F2] bg-white/80 text-[#5A7184] hover:border-[#0077C8]/55 hover:bg-[#EBF6FD] hover:text-[#00456F]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-white" : "text-[#8E9089]"
                        }`}
                      />
                      {opt.label}
                      {active && <Check className="h-3.5 w-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>
              {step1Attempted && !isRoleSelected && (
                <p className="text-xs text-[#D64545]">
                  Selecciona si eres propietario o arrendatario.
                </p>
              )}
            </div>

            {/* Tipo y Número de documento */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5 space-y-1.5">
                <label
                  htmlFor="doctype"
                  className="text-sm font-bold text-[#00456F]"
                >
                  Tipo documento *
                </label>
                <select
                  id="doctype"
                  value={documentType}
                  onChange={(e) => {
                    const nextType = e.target.value as DocumentType;
                    setDocumentType(nextType);
                    setDocumentNumber((prev) =>
                      sanitizeDocumentNumber(prev, nextType)
                    );
                  }}
                  className="afinia-input px-3 py-3 text-sm"
                >
                  {DOCUMENT_TYPES.map((dt) => (
                    <option key={dt.value} value={dt.value}>
                      {dt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-7 space-y-1.5">
                <label
                  htmlFor="docnum"
                  className="text-sm font-bold text-[#00456F]"
                >
                  Número de documento *
                </label>
                <input
                  id="docnum"
                  type="text"
                  inputMode={documentType === "PAS" ? "text" : "numeric"}
                  value={documentNumber}
                  onChange={(e) =>
                    setDocumentNumber(
                      sanitizeDocumentNumber(e.target.value, documentType)
                    )
                  }
                  placeholder="Solo números, sin puntos ni guiones"
                  className={`afinia-input px-4 py-3 ${
                    step1Attempted && !isDocValid ? "afinia-input-error" : ""
                  }`}
                />
                {step1Attempted && !isDocValid && (
                  <p className="text-xs text-[#D64545]">
                    Ingresa un documento válido (mínimo 5{" "}
                    {documentType === "PAS" ? "caracteres" : "dígitos"}).
                  </p>
                )}
              </div>
            </div>

            {/* Nombre completo */}
            <div className="space-y-1.5">
              <label
                htmlFor="nombre"
                className="text-sm font-bold text-[#00456F]"
              >
                Nombre completo *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9089]" />
                <input
                  id="nombre"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(formatProperName(e.target.value))}
                  placeholder="Ej. María Fernanda Gómez"
                  className={`afinia-input pl-10 pr-4 py-3 ${
                    step1Attempted && !isNameValid ? "afinia-input-error" : ""
                  }`}
                />
              </div>
              {(fullName.trim().length > 0 || step1Attempted) && !isNameValid && (
                <p className="text-xs text-[#D64545]">
                  Ingresa al menos un nombre y un apellido válidos.
                </p>
              )}
            </div>

            {/* CTA */}
            <button
              type="button"
              onClick={handleStep1Continue}
              disabled={nicChecking}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-display text-base font-bold text-white shadow-sm transition-all cursor-pointer active:scale-[0.99] ${
                canContinueStep1
                  ? "hover:brightness-105"
                  : "opacity-75 hover:opacity-90"
              }`}
              style={{ backgroundColor: "var(--azul)" }}
            >
              Siguiente
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ======================== PASO 2 ======================== */}
        {step === 2 && (
          <div className="animate-step space-y-4">
            <p className="text-xs sm:text-[0.8125rem] leading-relaxed text-[#5A7184]">
              Validamos tus datos de contacto para mantenernos comunicados
              contigo y enviarte tus beneficios.
            </p>

            {/* --- Tarjeta Celular + SMS OTP --- */}
            <div
              className={`rounded-2xl border p-4 transition-all ${
                smsOtp.verified
                  ? "border-[#BFE2B6] bg-[#F5FBF3]"
                  : "border-[#CFE4F2] bg-[#F8FBFE]"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      smsOtp.verified
                        ? "bg-[#4B9E3A] text-white"
                        : "bg-[#E1F0FA] text-[#0077C8]"
                    }`}
                  >
                    {smsOtp.verified ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Phone className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#00456F]">
                      Celular (SMS)
                    </p>
                    {smsOtp.verified && (
                      <p className="text-xs font-medium text-[#2F6E23] break-words">
                        +57 {phone.slice(0, 3)} {phone.slice(3, 6)}{" "}
                        {phone.slice(6)} · Verificado
                      </p>
                    )}
                  </div>
                </div>

                {smsOtp.verified && (
                  <button
                    type="button"
                    onClick={() => setSmsOtp(INITIAL_OTP)}
                    className="shrink-0 text-xs font-semibold text-[#0077C8] hover:underline cursor-pointer"
                  >
                    Cambiar
                  </button>
                )}
              </div>

              {!smsOtp.verified && (
                <div className="mt-3 space-y-3">
                  {!smsOtp.sent ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 rounded-md bg-[#E1F0FA] px-1.5 py-0.5 text-xs font-bold text-[#005B98]">
                          +57
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={phone}
                          onChange={(e) =>
                            setPhone(
                              e.target.value.replace(/\D/g, "").slice(0, 10)
                            )
                          }
                          placeholder="3001234567"
                          className="afinia-input pl-13 pr-3 py-2.5 text-sm"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={!isPhoneValid || smsOtp.sending}
                        onClick={() => void handleSendOtp("sms")}
                        className="shrink-0 rounded-xl px-4 py-2.5 font-display text-sm font-bold text-white transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 hover:brightness-105"
                        style={{ backgroundColor: "var(--azul)" }}
                      >
                        {smsOtp.sending ? (
                          <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                        ) : (
                          "Enviar código"
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-[#5A7184]">
                        <span>
                          Código enviado a{" "}
                          <strong className="text-[#00456F]">
                            {smsOtp.maskedTarget}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setSmsOtp(INITIAL_OTP)}
                          className="font-semibold text-[#0077C8] hover:underline cursor-pointer"
                        >
                          Cambiar número
                        </button>
                      </div>

                      <OtpInput
                        value={smsOtp.code}
                        onChange={(val) =>
                          setSmsOtp((prev) => ({
                            ...prev,
                            code: val,
                            error: "",
                          }))
                        }
                        onComplete={(val) => void handleVerifyOtp("sms", val)}
                        disabled={smsOtp.verifying}
                        hasError={Boolean(smsOtp.error)}
                        ariaLabelPrefix="Código SMS"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        {smsOtp.demoHint ? (
                          <span className="rounded-md bg-[#E1F0FA] px-2 py-0.5 font-medium text-[#005B98]">
                            Demo local: <strong>{smsOtp.demoHint}</strong>
                          </span>
                        ) : (
                          <span />
                        )}

                        {smsOtp.cooldown > 0 ? (
                          <span className="text-[#8E9089]">
                            Reenviar en {smsOtp.cooldown}s
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleSendOtp("sms")}
                            className="inline-flex items-center gap-1 font-semibold text-[#0077C8] hover:underline cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Reenviar SMS
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {smsOtp.error && (
                    <p className="text-xs font-medium text-[#D64545]">
                      {smsOtp.error}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* --- Tarjeta Correo + Email OTP --- */}
            <div
              className={`rounded-2xl border p-4 transition-all ${
                emailOtp.verified
                  ? "border-[#BFE2B6] bg-[#F5FBF3]"
                  : "border-[#CFE4F2] bg-[#F8FBFE]"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      emailOtp.verified
                        ? "bg-[#4B9E3A] text-white"
                        : "bg-[#E1F0FA] text-[#0077C8]"
                    }`}
                  >
                    {emailOtp.verified ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Mail className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#00456F]">
                      Correo electrónico
                    </p>
                    {emailOtp.verified && (
                      <div className="text-xs font-medium text-[#2F6E23]">
                        <p className="truncate">{email.trim()}</p>
                        <p className="text-[11px] font-semibold">Verificado</p>
                      </div>
                    )}
                  </div>
                </div>

                {emailOtp.verified && (
                  <button
                    type="button"
                    onClick={() => setEmailOtp(INITIAL_OTP)}
                    className="shrink-0 text-xs font-semibold text-[#0077C8] hover:underline cursor-pointer"
                  >
                    Cambiar
                  </button>
                )}
              </div>

              {!emailOtp.verified && (
                <div className="mt-3 space-y-3">
                  {!emailOtp.sent ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="tunombre@correo.com"
                        className="afinia-input flex-1 px-3.5 py-2.5 text-sm"
                      />
                      <button
                        type="button"
                        disabled={!isEmailValid || emailOtp.sending}
                        onClick={() => void handleSendOtp("email")}
                        className="shrink-0 rounded-xl px-4 py-2.5 font-display text-sm font-bold text-white transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 hover:brightness-105"
                        style={{ backgroundColor: "var(--azul)" }}
                      >
                        {emailOtp.sending ? (
                          <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                        ) : (
                          "Enviar código"
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-[#5A7184]">
                        <span className="truncate pr-2">
                          Código enviado a{" "}
                          <strong className="text-[#00456F]">
                            {emailOtp.maskedTarget}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setEmailOtp(INITIAL_OTP)}
                          className="shrink-0 font-semibold text-[#0077C8] hover:underline cursor-pointer"
                        >
                          Cambiar correo
                        </button>
                      </div>

                      <OtpInput
                        value={emailOtp.code}
                        onChange={(val) =>
                          setEmailOtp((prev) => ({
                            ...prev,
                            code: val,
                            error: "",
                          }))
                        }
                        onComplete={(val) => void handleVerifyOtp("email", val)}
                        disabled={emailOtp.verifying}
                        hasError={Boolean(emailOtp.error)}
                        ariaLabelPrefix="Código correo"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        {emailOtp.demoHint ? (
                          <span className="rounded-md bg-[#E1F0FA] px-2 py-0.5 font-medium text-[#005B98]">
                            Demo local: <strong>{emailOtp.demoHint}</strong>
                          </span>
                        ) : (
                          <span />
                        )}

                        {emailOtp.cooldown > 0 ? (
                          <span className="text-[#8E9089]">
                            Reenviar en {emailOtp.cooldown}s
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleSendOtp("email")}
                            className="inline-flex items-center gap-1 font-semibold text-[#0077C8] hover:underline cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Reenviar correo
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {emailOtp.error && (
                    <p className="text-xs font-medium text-[#D64545]">
                      {emailOtp.error}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Navigation */}
            <div className="grid grid-cols-2 gap-2.5 pt-1 items-stretch">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl border border-[#CFE4F2] bg-white px-3 py-3 font-display text-sm font-bold text-[#005B98] hover:bg-[#F2F8FC] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Volver
              </button>
              <button
                type="button"
                disabled={!canContinueStep2}
                onClick={() => setStep(3)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl px-3 py-3 font-display text-sm font-bold text-white shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 hover:brightness-105"
                style={{ backgroundColor: "var(--azul)" }}
              >
                Continuar
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* ======================== PASO 3 ======================== */}
        {step === 3 && (
          <form onSubmit={handleFinalSubmit} className="animate-step space-y-5">
            {/* Boolean Referral Question (Sí / No) */}
            <div className="rounded-2xl border border-[#CFE4F2] bg-[#F8FBFE] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#00456F]">
                  <Gift className="h-4 w-4 text-[#F68D2E]" />
                  ¿Te refirió alguien?
                </span>
                <div className="inline-flex rounded-xl border border-[#CFE4F2] bg-white p-0.5">
                  <button
                    type="button"
                    aria-pressed={hasReferral}
                    onClick={() => setHasReferral(true)}
                    className={`rounded-lg px-3.5 py-1.5 font-display text-xs font-bold transition-all cursor-pointer ${
                      hasReferral
                        ? "bg-[#0077C8] text-white shadow-2xs"
                        : "text-[#5A7184] hover:text-[#00456F]"
                    }`}
                  >
                    Sí
                  </button>
                  <button
                    type="button"
                    aria-pressed={!hasReferral}
                    onClick={() => {
                      setHasReferral(false);
                      setReferralCode("");
                      setReferralFromUrl(false);
                    }}
                    className={`rounded-lg px-3.5 py-1.5 font-display text-xs font-bold transition-all cursor-pointer ${
                      !hasReferral
                        ? "bg-[#0077C8] text-white shadow-2xs"
                        : "text-[#5A7184] hover:text-[#00456F]"
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>

              {hasReferral && (
                <div className="space-y-1.5 animate-step">
                  <input
                    id="refcode"
                    type="text"
                    maxLength={9}
                    value={referralCode}
                    onChange={(e) => {
                      setReferralCode(e.target.value.toUpperCase());
                      setReferralFromUrl(false);
                    }}
                    placeholder="Ingresa el código de referido"
                    className={`afinia-input px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal placeholder:font-normal ${
                      normalizedRef && !isReferralValid
                        ? "afinia-input-error"
                        : normalizedRef && isReferralValid
                          ? "afinia-input-ok"
                          : ""
                    }`}
                  />
                  {normalizedRef && !isReferralValid ? (
                    <p className="text-xs text-[#D64545]">
                      El código debe tener el formato AFN-XXXXX.
                    </p>
                  ) : referralFromUrl ? (
                    <p className="text-[11px] font-medium text-[#2F6E23]">
                      Código precargado automáticamente desde tu enlace de
                      invitación.
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#6B8194]">
                      Ingresa el código de tu referido y ganen más puntos juntos.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 2 Required Consents with Policy Hyperlinks */}
            <div className="space-y-2.5">
              <p className="font-display text-sm font-bold text-[#00456F]">
                Autorizaciones para completar tu registro *
              </p>

              <label
                htmlFor="c1"
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs leading-relaxed transition-colors cursor-pointer ${
                  c1Privacy
                    ? "border-[#0077C8] bg-[#F2F8FC] text-[#00456F]"
                    : "border-[#CFE4F2] bg-white text-[#4B6375] hover:bg-[#FAFDFE]"
                }`}
              >
                <input
                  id="c1"
                  type="checkbox"
                  checked={c1Privacy}
                  onChange={(e) => setC1Privacy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0077C8] cursor-pointer"
                />
                <span>
                  Autorizo el tratamiento de mis datos personales conforme a la{" "}
                  <a
                    href={PRIVACY_POLICY_URL}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-[#0077C8] underline underline-offset-2 hover:text-[#00456F]"
                  >
                    Política de Tratamiento de Datos de Afinia
                  </a>
                  .
                </span>
              </label>

              <label
                htmlFor="c3"
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs leading-relaxed transition-colors cursor-pointer ${
                  c3Terms
                    ? "border-[#0077C8] bg-[#F2F8FC] text-[#00456F]"
                    : "border-[#CFE4F2] bg-white text-[#4B6375] hover:bg-[#FAFDFE]"
                }`}
              >
                <input
                  id="c3"
                  type="checkbox"
                  checked={c3Terms}
                  onChange={(e) => setC3Terms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0077C8] cursor-pointer"
                />
                <span>
                  Autorizo los{" "}
                  <a
                    href={RIDE_TERMS_URL}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-[#0077C8] underline underline-offset-2 hover:text-[#00456F]"
                  >
                    Términos y Condiciones de la campaña RIDE de Afinia
                  </a>{" "}
                  y el programa de puntos.
                </span>
              </label>
            </div>

            {submitError && (
              <div className="rounded-xl border border-[#F3C0C0] bg-[#FFF5F5] px-3.5 py-2.5 text-xs font-medium text-[#B83232]">
                {submitError}
              </div>
            )}

            {/* Navigation & Submit */}
            <div className="grid grid-cols-2 gap-2.5 pt-1 items-stretch">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={submitting}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl border border-[#CFE4F2] bg-white px-3 py-3 font-display text-xs sm:text-sm font-bold text-[#005B98] hover:bg-[#F2F8FC] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Volver
              </button>
              <button
                id="finish"
                type="submit"
                disabled={!canSubmit}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl px-3 py-3 font-display text-xs sm:text-sm font-bold text-white shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 hover:brightness-105 text-center leading-tight"
                style={{ backgroundColor: "var(--azul)" }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="hidden sm:inline-block h-4 w-4 shrink-0" />
                    Finalizar y participar
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ======================== PASO 4: CONFIRMACIÓN ======================== */}
        {step === 4 && result && (
          <div className="animate-step space-y-5">
            {/* Celebration Header */}
            <div className="flex flex-col items-center text-center space-y-2.5 pt-1">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF8EB] text-[#4B9E3A] border border-[#C6E6BE]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#00456F]">
                  ¡Gracias, {fullName.trim().split(" ")[0]}!
                </p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#A1C842]/20 to-[#4EC3E0]/20 border border-[#A1C842]/50 px-4 py-1.5 font-display text-sm font-bold text-[#2F6E23]">
                <Sparkles className="h-4 w-4 text-[#F68D2E]" />+
                {result.pointsAwarded} puntos por actualizar tus datos
              </div>
            </div>

            {/* Dynamic Profile CTA Zone */}
            <DynamicCtaCard
              variant={result.profileVariant}
              balance={result.balanceFormatted ?? "$86.400"}
              paymentPortalUrl={result.paymentPortalUrl}
            />

            {/* Referral Card */}
            <div className="rounded-2xl border border-[#CFE4F2] bg-[#F2F8FC] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gift className="h-4 w-4 shrink-0 text-[#F68D2E]" />
                  <p className="font-display text-sm font-bold text-[#00456F]">
                    Invita a más personas a participar y gana más puntos
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-white px-2.5 py-0.5 font-display text-xs font-bold text-[#0077C8] border border-[#CFE4F2]">
                  {result.referralCode}
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-white border border-[#CFE4F2] px-3 py-2 text-xs text-[#00456F]">
                <span className="truncate flex-1 font-medium">
                  {shareReferralUrl.replace(/^https?:\/\//, "")}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyReferral()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CFE4F2] bg-white px-3 py-2.5 font-display text-xs font-bold text-[#005B98] hover:bg-[#E1F0FA]/50 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#4B9E3A]" />
                      ¡Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar enlace
                    </>
                  )}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `¡Actualiza tus datos con Afinia y gana puntos! Usa mi enlace: ${shareReferralUrl}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-2.5 font-display text-xs font-bold text-white hover:brightness-95 transition-all"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>

            {/* ALIX WhatsApp Confirmation */}
            <div className="flex items-start gap-3 rounded-2xl border border-[#C6E6BE] bg-[#F5FBF3] px-4 py-3 text-xs text-[#2F6E23]">
              <MessageCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#4B9E3A]" />
              <p className="leading-relaxed">
                <strong>Confirmación ALIX WhatsApp:</strong> En unos minutos
                recibirás tu comprobante de actualización y acceso directo a
                nuestros canales digitales en tu WhatsApp registrado.
              </p>
            </div>

            <a
              href={POINTS_PORTAL_URL}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#CFE4F2] bg-white/80 py-3 font-display text-xs sm:text-sm font-bold text-[#005B98] hover:bg-[#F2F8FC] hover:text-[#00456F] transition-colors"
            >
              <Sparkles className="h-4 w-4 text-[#F68D2E]" />
              Consultar mis puntos
            </a>
          </div>
        )}
      </div>

      <NicHelpModal open={nicHelpOpen} onClose={() => setNicHelpOpen(false)} />
    </div>
  );
}

function DynamicCtaCard({
  variant,
  balance,
  paymentPortalUrl,
}: {
  variant: CtaProfileVariant;
  balance: string;
  paymentPortalUrl: string;
}) {
  if (variant === "pse") {
    return (
      <div className="rounded-2xl bg-gradient-to-br from-[#0077C8] to-[#005B98] p-4 text-white shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-display text-[11px] font-bold">
              <CreditCard className="h-3 w-3" />
              Factura disponible
            </span>
            <p className="font-display text-base font-bold">
              Paga tu factura en línea con PSE y gana más puntos
            </p>
            <p className="text-xs text-white/85">
              Saldo actual estimado: <strong>{balance}</strong> · Sin filas ni
              comisiones.
            </p>
          </div>
        </div>
        <a
          href={paymentPortalUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex w-full items-center justify-center rounded-xl bg-white py-2.5 font-display text-xs font-bold text-[#005B98] hover:bg-[#F2F8FC] transition-colors"
        >
          Ir a pagar con PSE →
        </a>
      </div>
    );
  }

  if (variant === "acuerdo") {
    return (
      <div className="rounded-2xl bg-gradient-to-br from-[#F68D2E] to-[#E07516] p-4 text-white shadow-sm">
        <p className="font-display text-base font-bold">
          Ponte al día con un acuerdo flexible
        </p>
        <p className="mt-1 text-xs text-white/90">
          Tienes opciones de financiación disponibles desde tu celular sin
          acercarte a oficinas.
        </p>
        <button
          type="button"
          className="mt-3 w-full rounded-xl bg-white py-2.5 font-display text-xs font-bold text-[#C86007] hover:bg-[#FFF8F1] transition-colors cursor-pointer"
        >
          Consultar acuerdo de pago →
        </button>
      </div>
    );
  }

  if (variant === "energia") {
    return (
      <div className="rounded-2xl bg-gradient-to-br from-[#4EC3E0] to-[#0077C8] p-4 text-white shadow-sm">
        <div className="flex items-center gap-1.5 font-display text-base font-bold">
          <Zap className="h-4 w-4" />
          Monitorea tu consumo de energía
        </div>
        <p className="mt-1 text-xs text-white/90">
          Revisa tu historial de consumo y recibe consejos para ahorrar mes a
          mes.
        </p>
        <button
          type="button"
          className="mt-3 w-full rounded-xl bg-white py-2.5 font-display text-xs font-bold text-[#005B98] hover:bg-[#F2F8FC] transition-colors cursor-pointer"
        >
          Ver mi consumo →
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#4B9E3A] to-[#3B822D] p-4 text-white shadow-sm">
      <div className="flex items-center gap-1.5 font-display text-base font-bold">
        <FileCheck2 className="h-4 w-4" />
        ¡Activa tu factura digital!
      </div>
      <p className="mt-1 text-xs text-white/90">
        Recíbela primero en tu correo y WhatsApp, cuida el planeta y suma más
        puntos RIDE.
      </p>
      <button
        type="button"
        className="mt-3 w-full rounded-xl bg-white py-2.5 font-display text-xs font-bold text-[#2F6E23] hover:bg-[#F3FAF1] transition-colors cursor-pointer"
      >
        Activar factura digital →
      </button>
    </div>
  );
}
