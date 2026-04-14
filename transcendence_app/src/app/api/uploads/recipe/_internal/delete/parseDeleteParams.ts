import { NextResponse } from "next/server";

export function parseDeleteParams(request: Request): { recipeId: number } | NextResponse {
  const { searchParams } = new URL(request.url);
  const recipeIdParam = searchParams.get("recipeId");
  if (!recipeIdParam || !/^\d+$/.test(recipeIdParam)) {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }
  return { recipeId: parseInt(recipeIdParam, 10) };
}
