import { NextResponse } from "next/server";

export function parseDeleteParams(
  request: Request
): { recipeId: number; imageIndex?: number } | NextResponse {
  const { searchParams } = new URL(request.url);

  const recipeIdParam = searchParams.get("recipeId");
  if (!recipeIdParam || !/^\d+$/.test(recipeIdParam)) {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }

  const imageIndexParam = searchParams.get("imageIndex");
  if (imageIndexParam !== null) {
    const imageIndex = parseInt(imageIndexParam, 10);
    if (!/^\d+$/.test(imageIndexParam) || imageIndex <= 0) {
      return NextResponse.json(
        { error: "Invalid imageIndex: must be an integer > 0" },
        { status: 400 }
      );
    }
    return { recipeId: parseInt(recipeIdParam, 10), imageIndex };
  }

  return { recipeId: parseInt(recipeIdParam, 10) };
}
