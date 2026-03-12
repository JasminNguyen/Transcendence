import fs from "fs";
import path from "path";

const SAFE_NAME_RE = /^[A-Za-z0-9_-]+$/;

function sanitizeName(raw: string): string | null {
  const trimmed = raw.trim();
  return SAFE_NAME_RE.test(trimmed) ? trimmed : null;
}

const imageCache = new Map<string, string>();

export function getIngredientImage(name: string): string {
  const safe = sanitizeName(name);

  if (safe === null) {
    return `/ingredients/default.webp`;
  }

  const cached = imageCache.get(safe);
  if (cached !== undefined) {
    return cached;
  }

  const fullPath = path.join(
    process.cwd(),
    "public",
    "ingredients",
    `${safe}.webp`,
  );
  const url = fs.existsSync(fullPath)
    ? `/ingredients/${safe}.webp`
    : `/ingredients/default.webp`;

  imageCache.set(safe, url);
  return url;
}
