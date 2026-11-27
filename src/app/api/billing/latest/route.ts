import { NextResponse } from "next/server";
import { getLatestBillByNic } from "@/lib/integrations";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const nic = (searchParams.get("nic") ?? "").replace(/\D/g, "");

    if (nic.length !== 7) {
      return NextResponse.json(
        { message: "El parámetro nic debe tener 7 dígitos." },
        { status: 400 }
      );
    }

    const bill = await getLatestBillByNic(nic);
    return NextResponse.json(bill);
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "No fue posible consultar la última factura.",
      },
      { status: 500 }
    );
  }
}
