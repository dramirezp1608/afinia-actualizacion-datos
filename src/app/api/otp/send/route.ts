import { NextResponse } from "next/server";
import { sendOtpCode } from "@/lib/integrations";
import type { OtpChannel } from "@/types/registration";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      channel?: OtpChannel;
      destination?: string;
    };

    if (
      (body.channel !== "sms" && body.channel !== "email") ||
      !body.destination?.trim()
    ) {
      return NextResponse.json(
        { sent: false, message: "Canal o destino inválido." },
        { status: 400 }
      );
    }

    const result = await sendOtpCode(body.channel, body.destination.trim());
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        sent: false,
        message:
          error instanceof Error
            ? error.message
            : "No fue posible enviar el código de verificación.",
      },
      { status: 500 }
    );
  }
}
