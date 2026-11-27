import { NextResponse } from "next/server";
import { validateContractNic } from "@/lib/integrations";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { nic?: string };
    const nic = body.nic ?? "";
    const result = await validateContractNic(nic);

    return NextResponse.json(result, {
      status: result.valid ? 200 : 422,
    });
  } catch (error) {
    return NextResponse.json(
      {
        valid: false,
        message:
          error instanceof Error
            ? error.message
            : "No fue posible validar el contrato.",
      },
      { status: 500 }
    );
  }
}
