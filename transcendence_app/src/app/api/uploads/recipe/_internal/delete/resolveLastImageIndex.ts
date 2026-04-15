import { NextResponse } from "next/server";

export function resolveLastImageIndex(imageCount: number | null): number | NextResponse {
  const count = imageCount ?? 0;
  if (count === 0) {
    return NextResponse.json({ error: "No images to delete" }, { status: 400 });
  }
  return count - 1;
}
