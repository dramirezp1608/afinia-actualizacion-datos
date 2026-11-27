import { NextResponse } from "next/server";
import { verifyOtpCode } from "@/lib/integrations";
import type { OtpChannel } from "@/types/registration";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      channel?: OtpChannel;
      destination?: string;
      code?: string;
    };

    if (
      (body.channel !== "sms" && body.channel !== "email") ||
      !body.destination?.trim() ||
      !body.code?.trim()
    ) {
      return NextResponse.json(
        { verified: false, message: "Faltan datos para verificar el código." },
        { status: 400 }
      );
    }

    const result = await verifyOtpCode(
      body.channel,
      body.destination.trim(),
      body.code.trim()
    );

    return NextResponse.json(result, {
      status: result.verified ? 200 : 422,
    });
  } catch (error) {
    return NextResponse.json(
      {
        verified: false,
        message:
          error instanceof Error
            ? error.message
            : "No fue posible verificar el código.",
      },
      { status: 500 }
    );
  }
}
