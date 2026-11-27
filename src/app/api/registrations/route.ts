import { NextResponse } from "next/server";
import { submitRegistration } from "@/lib/integrations";
import type { RegistrationPayload } from "@/types/registration";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as RegistrationPayload;

    if (
      !payload.nic ||
      !payload.fullName ||
      !payload.documentNumber ||
      !payload.phoneVerificationToken ||
      !payload.emailVerificationToken ||
      !payload.consents?.privacyPolicy ||
      !payload.consents?.termsAndConditions
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Completa todos los campos obligatorios y verificaciones antes de enviar.",
        },
        { status: 400 }
      );
    }

    const result = await submitRegistration(payload);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Ocurrió un error al guardar tu registro.",
      },
      { status: 500 }
    );
  }
}
