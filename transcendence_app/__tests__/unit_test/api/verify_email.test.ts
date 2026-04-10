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
function makeRequest(token?: string) {
  const url = token
    ? `http://localhost:3000/api/verify-email?token=${token}`
    : "http://localhost:3000/api/verify-email";
  return new Request(url);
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
    expect(res.headers.get("location")).toContain("reason=missing_token");
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  test("redirects to error page when token is invalid", async () => {
    mockFindUnique.mockResolvedValue(null);

    const res = await GET(makeRequest("bad-token"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("reason=invalid_token");
    expect(mockFindUnique).toHaveBeenCalledWith({ where: { tokenHash: "hash(bad-token)" } });
  });

  test("redirects to error page and deletes record when token is expired", async () => {
    const expiredRecord = { ...VALID_RECORD, expiresAt: new Date(Date.now() - 1000) };
    mockFindUnique.mockResolvedValue(expiredRecord);
    mockDelete.mockResolvedValue(undefined);

    const res = await GET(makeRequest("valid-token"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("reason=expired_token");
    expect(mockDelete).toHaveBeenCalledWith({ where: { id: "rec-1" } });
  });

  test("verifies user and deletes token on valid token, then redirects to login", async () => {
    mockFindUnique.mockResolvedValue(VALID_RECORD);

    const res = await GET(makeRequest("valid-token"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login?verified=true");
    // transaction must be called to atomically verify + delete
    expect(mockTransaction).toHaveBeenCalled();
  });

  test("looks up token by its sha256 hash", async () => {
    mockFindUnique.mockResolvedValue(VALID_RECORD);

    await GET(makeRequest("valid-token"));
    expect(mockFindUnique).toHaveBeenCalledWith({ where: { tokenHash: "hash(valid-token)" } });
  });
});
