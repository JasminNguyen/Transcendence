import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const uptime = process.uptime();

  try {
    await prisma.$queryRawUnsafe("SELECT 1");
    return NextResponse.json(
      { status: "healthy", db: "connected", uptime: Math.floor(uptime) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { status: "unhealthy", db: "disconnected", uptime: Math.floor(uptime) },
      { status: 503 }
    );
  }
}
