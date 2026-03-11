import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function loadEnvFile(filePath: string): void {
  if (!fs.existsSync(filePath)) return;

  const envContent = fs.readFileSync(filePath, "utf8");

  for (const rawLine of envContent.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (line.length === 0 || line.startsWith("#")) continue;

    const withoutExport = line.startsWith("export ")
      ? line.slice(7).trim()
      : line;

    const separatorIndex = withoutExport.indexOf("=");

    if (separatorIndex <= 0) continue;

    const key = withoutExport.slice(0, separatorIndex).trim();

    if (!key || process.env[key] !== undefined) continue;

    let value = withoutExport.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function getDatabaseUrl(): string {
  loadEnvFile(path.resolve(process.cwd(), ".env"));
  loadEnvFile(path.resolve(process.cwd(), "../.env"));

  const databaseUrl = process.env.DATABASE_URL;

  if (typeof databaseUrl !== "string" || databaseUrl.length === 0) {
    throw new Error(
      "DATABASE_URL is missing. Define it in transcendence_app/.env or ../.env."
    );
  }

  let parsedDatabaseUrl: URL;

  try {
    parsedDatabaseUrl = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL must be a valid URL.");
  }

  if (parsedDatabaseUrl.password.length === 0) {
    const fallbackPassword = process.env.POSTGRES_PASSWORD;

    if (typeof fallbackPassword !== "string" || fallbackPassword.length === 0) {
      throw new Error(
        "DATABASE_URL must include a password, or POSTGRES_PASSWORD must be set."
      );
    }

    parsedDatabaseUrl.password = fallbackPassword;
    return parsedDatabaseUrl.toString();
  }

  return databaseUrl;
}

const databaseUrl = getDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
