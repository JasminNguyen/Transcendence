import { POST } from "../../../src/app/api/verify-email/resend/route";
import { sendVerificationEmail } from "@/lib/email/sendEmail";

// ──────────────────────────────────────────────────────────────────────────────
// Mocks
// ──────────────────────────────────────────────────────────────────────────────
const mockFindUnique = jest.fn();
const mockDeleteMany = jest.fn();
const mockCreate = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
    emailVerificationToken: {
      deleteMany: (...args: unknown[]) => mockDeleteMany(...args),
      create: (...args: unknown[]) => mockCreate(...args),
    },
    $transaction: (ops: Promise<unknown>[]) => Promise.all(ops),
  },
}));

jest.mock("@/lib/crypto", () => ({
  __esModule: true,
  default: (input: string) => `hash(${input})`,
}));

jest.mock("@/lib/email/sendEmail", () => ({
  sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
}));

// ──────────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────────
function makeRequest(
  body: unknown,
  baseUrl: string = "http://localhost:3000",
  extraHeaders?: Record<string, string>
) {
  return new Request(`${baseUrl}/api/verify-email/resend`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...extraHeaders },
    body: JSON.stringify(body),
  });
}

const UNVERIFIED_USER = { id: "user-1", email: "test@example.com", emailVerified: false };
const VERIFIED_USER = { id: "user-2", email: "done@example.com", emailVerified: true };

// ──────────────────────────────────────────────────────────────────────────────
// Tests
// ──────────────────────────────────────────────────────────────────────────────
describe("POST /api/verify-email/resend", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDeleteMany.mockResolvedValue(undefined);
    mockCreate.mockResolvedValue(undefined);
  });

  test("returns 400 when email field is missing", async () => {
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(400);
  });

  test("returns 400 when email is not a string", async () => {
    const res = await POST(makeRequest({ email: 42 }));
    expect(res.status).toBe(400);
  });

  test("returns 400 when body is invalid JSON", async () => {
    const req = new Request("http://localhost:3000/api/verify-email/resend", {
      method: "POST",
      body: "not-json",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  test("always returns 200 for unknown email (anti-enumeration)", async () => {
    mockFindUnique.mockResolvedValue(null);

    const res = await POST(makeRequest({ email: "nobody@example.com" }));
    expect(res.status).toBe(200);
    expect(mockDeleteMany).not.toHaveBeenCalled();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  test("always returns 200 for already-verified user and does not resend", async () => {
    mockFindUnique.mockResolvedValue(VERIFIED_USER);

    const res = await POST(makeRequest({ email: "done@example.com" }));
    expect(res.status).toBe(200);
    expect(mockDeleteMany).not.toHaveBeenCalled();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  test("replaces existing token and returns 200 for unverified user", async () => {
    mockFindUnique.mockResolvedValue(UNVERIFIED_USER);

    const res = await POST(makeRequest({ email: "test@example.com" }));
    expect(res.status).toBe(200);
    expect(mockDeleteMany).toHaveBeenCalledWith({ where: { userId: "user-1" } });
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userId: "user-1" }) })
    );
  });

  test("stores token hash, not raw token", async () => {
    mockFindUnique.mockResolvedValue(UNVERIFIED_USER);

    await POST(makeRequest({ email: "test@example.com" }));
    const createCall = mockCreate.mock.calls[0][0];
    expect(createCall.data.tokenHash).toMatch(/^hash\(/);
  });

  test("normalizes email to lowercase before lookup", async () => {
    mockFindUnique.mockResolvedValue(UNVERIFIED_USER);

    await POST(makeRequest({ email: "Test@Example.COM" }));
    expect(mockFindUnique).toHaveBeenCalledWith({ where: { email: "test@example.com" } });
  });

  // Regression: the emailed verification link must use the origin of the incoming
  // request, not a hardcoded APP_URL. Otherwise a user signing up on a LAN IP or
  // a secondary domain gets a link pointing somewhere they can't reach.
  test("passes the request origin to sendVerificationEmail (X-Forwarded-* preserved)", async () => {
    mockFindUnique.mockResolvedValue(UNVERIFIED_USER);

    await POST(
      makeRequest({ email: "test@example.com" }, "http://app:3000", {
        "x-forwarded-proto": "https",
        "x-forwarded-host": "192.168.1.42:8443",
      })
    );

    expect(sendVerificationEmail).toHaveBeenCalledWith(
      "test@example.com",
      expect.any(String),
      "https://192.168.1.42:8443"
    );
  });
});
