import { GET } from "../../../src/app/api/verify-email/route";

// ──────────────────────────────────────────────────────────────────────────────
// Mocks
// ──────────────────────────────────────────────────────────────────────────────
const mockFindUnique = jest.fn();
const mockDelete = jest.fn();
const mockUpdate = jest.fn();
const mockTransaction = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: {
    emailVerificationToken: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      delete: (...args: unknown[]) => mockDelete(...args),
    },
    user: {
      update: (...args: unknown[]) => mockUpdate(...args),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

// sha256 is deterministic — just return a fixed hash for the test token
jest.mock("@/lib/crypto", () => ({
  __esModule: true,
  default: (input: string) => `hash(${input})`,
}));

// ──────────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────────
const DEFAULT_BASE = "http://localhost:3000";

function makeRequest(token?: string, base: string = DEFAULT_BASE, headers?: HeadersInit) {
  const url = token ? `${base}/api/verify-email?token=${token}` : `${base}/api/verify-email`;
  return new Request(url, headers ? { headers } : undefined);
}

function parseLocation(res: Response): URL {
  const loc = res.headers.get("location");
  if (!loc) throw new Error("expected a redirect Location header");
  return new URL(loc);
}

const VALID_RECORD = {
  id: "rec-1",
  tokenHash: "hash(valid-token)",
  userId: "user-1",
  expiresAt: new Date(Date.now() + 60_000), // 1 minute in the future
  createdAt: new Date(),
};

// ──────────────────────────────────────────────────────────────────────────────
// Tests
// ──────────────────────────────────────────────────────────────────────────────
describe("GET /api/verify-email", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTransaction.mockResolvedValue(undefined);
  });

  test("redirects to error page when token is missing", async () => {
    const res = await GET(makeRequest());
    expect(res.status).toBe(307);
    const loc = parseLocation(res);
    expect(loc.origin).toBe(DEFAULT_BASE);
    expect(loc.pathname).toBe("/verify-email/error");
    expect(loc.searchParams.get("reason")).toBe("missing_token");
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  test("redirects to error page when token is invalid", async () => {
    mockFindUnique.mockResolvedValue(null);

    const res = await GET(makeRequest("bad-token"));
    expect(res.status).toBe(307);
    const loc = parseLocation(res);
    expect(loc.origin).toBe(DEFAULT_BASE);
    expect(loc.pathname).toBe("/verify-email/error");
    expect(loc.searchParams.get("reason")).toBe("invalid_token");
    expect(mockFindUnique).toHaveBeenCalledWith({ where: { tokenHash: "hash(bad-token)" } });
  });

  test("redirects to error page and deletes record when token is expired", async () => {
    const expiredRecord = { ...VALID_RECORD, expiresAt: new Date(Date.now() - 1000) };
    mockFindUnique.mockResolvedValue(expiredRecord);
    mockDelete.mockResolvedValue(undefined);

    const res = await GET(makeRequest("valid-token"));
    expect(res.status).toBe(307);
    const loc = parseLocation(res);
    expect(loc.origin).toBe(DEFAULT_BASE);
    expect(loc.pathname).toBe("/verify-email/error");
    expect(loc.searchParams.get("reason")).toBe("expired_token");
    expect(mockDelete).toHaveBeenCalledWith({ where: { id: "rec-1" } });
  });

  test("verifies user and deletes token on valid token, then redirects to login", async () => {
    mockFindUnique.mockResolvedValue(VALID_RECORD);

    const res = await GET(makeRequest("valid-token"));
    expect(res.status).toBe(307);
    const loc = parseLocation(res);
    expect(loc.origin).toBe(DEFAULT_BASE);
    expect(loc.pathname).toBe("/login");
    expect(loc.searchParams.get("verified")).toBe("true");
    // transaction must be called to atomically verify + delete
    expect(mockTransaction).toHaveBeenCalled();
  });

  test("looks up token by its sha256 hash", async () => {
    mockFindUnique.mockResolvedValue(VALID_RECORD);

    await GET(makeRequest("valid-token"));
    expect(mockFindUnique).toHaveBeenCalledWith({ where: { tokenHash: "hash(valid-token)" } });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Regression tests for the getAppUrl-hardcoded-localhost bug. The redirect
  // Location must reflect the origin the user actually accessed, not a
  // configured/hardcoded value — otherwise remote users clicking an email link
  // get redirected to https://localhost:8443 and can't verify.
  // ────────────────────────────────────────────────────────────────────────────
  test("redirect Location inherits the incoming request origin (same-origin case)", async () => {
    mockFindUnique.mockResolvedValue(VALID_RECORD);

    const res = await GET(makeRequest("valid-token", "https://transcendence.example.com"));
    expect(parseLocation(res).origin).toBe("https://transcendence.example.com");
  });

  test("redirect Location honors X-Forwarded-Proto and X-Forwarded-Host from reverse proxy", async () => {
    mockFindUnique.mockResolvedValue(VALID_RECORD);

    // Simulates the nginx -> app hop: incoming socket is http://app:3000,
    // but the original client request was https://transcendence.example.com.
    const res = await GET(
      makeRequest("valid-token", "http://app:3000", {
        "x-forwarded-proto": "https",
        "x-forwarded-host": "transcendence.example.com",
      })
    );
    expect(parseLocation(res).origin).toBe("https://transcendence.example.com");
  });

  test("error redirect also honors the incoming request origin", async () => {
    const res = await GET(
      makeRequest(undefined, "http://app:3000", {
        "x-forwarded-proto": "https",
        "x-forwarded-host": "transcendence.example.com",
      })
    );
    const loc = parseLocation(res);
    expect(loc.origin).toBe("https://transcendence.example.com");
    expect(loc.searchParams.get("reason")).toBe("missing_token");
  });
});
