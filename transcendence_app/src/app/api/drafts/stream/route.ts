import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "This endpoint has moved. Use POST /api/drafts/prepare instead." },
    { status: 410 }
  );
}
