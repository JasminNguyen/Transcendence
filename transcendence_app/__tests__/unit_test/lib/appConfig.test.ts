import { getAppUrl, getRequestOrigin } from "@/lib/appConfig";

const originalEnv = { ...process.env };

function setEnv(overrides: Record<string, string | undefined>) {
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

describe("getAppUrl", () => {
  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("in production", () => {
    beforeEach(() => {
      setEnv({ NODE_ENV: "production", APP_URL: undefined, DEV_APP_URL: undefined });
    });

    test("returns APP_URL when set", () => {
      setEnv({ APP_URL: "https://transcendence.example.com" });
      expect(getAppUrl()).toBe("https://transcendence.example.com");
    });

    test("strips trailing slashes from APP_URL", () => {
      setEnv({ APP_URL: "https://transcendence.example.com///" });
      expect(getAppUrl()).toBe("https://transcendence.example.com");
    });

    test("throws a clear error when APP_URL is unset — no silent localhost fallback", () => {
      expect(() => getAppUrl()).toThrow(/APP_URL is required in production/);
    });

    test("throws when APP_URL is an empty string", () => {
      setEnv({ APP_URL: "" });
      expect(() => getAppUrl()).toThrow(/APP_URL is required in production/);
    });
  });

  describe("in development", () => {
    beforeEach(() => {
      setEnv({
        NODE_ENV: "development",
        APP_URL: undefined,
        DEV_APP_URL: undefined,
        NEXT_PUBLIC_APP_URL: undefined,
      });
    });

    test("returns DEV_APP_URL when set", () => {
      setEnv({ DEV_APP_URL: "http://localhost:4000" });
      expect(getAppUrl()).toBe("http://localhost:4000");
    });

    test("falls back to NEXT_PUBLIC_APP_URL when DEV_APP_URL is unset", () => {
      setEnv({ NEXT_PUBLIC_APP_URL: "http://localhost:4000" });
      expect(getAppUrl()).toBe("http://localhost:4000");
    });

    test("falls back to http://localhost:3000 when no dev var is set", () => {
      expect(getAppUrl()).toBe("http://localhost:3000");
    });

    test("does NOT throw when APP_URL is unset (dev has a safe fallback)", () => {
      expect(() => getAppUrl()).not.toThrow();
    });
  });
});

describe("getRequestOrigin", () => {
  test("uses the request URL's own origin when no proxy headers are present", () => {
    const req = new Request("https://transcendence.example.com/api/verify-email?token=abc");
    expect(getRequestOrigin(req)).toBe("https://transcendence.example.com");
  });

  test("prefers X-Forwarded-Host + X-Forwarded-Proto over the request URL", () => {
    const req = new Request("http://app:3000/api/verify-email?token=abc", {
      headers: {
        "x-forwarded-proto": "https",
        "x-forwarded-host": "transcendence.example.com",
      },
    });
    expect(getRequestOrigin(req)).toBe("https://transcendence.example.com");
  });

  test("preserves non-default ports carried in X-Forwarded-Host", () => {
    const req = new Request("http://app:3000/api/verify-email?token=abc", {
      headers: {
        "x-forwarded-proto": "https",
        "x-forwarded-host": "localhost:8443",
      },
    });
    expect(getRequestOrigin(req)).toBe("https://localhost:8443");
  });

  test("falls back to the Host header when X-Forwarded-Host is missing", () => {
    const req = new Request("http://app:3000/api/verify-email?token=abc", {
      headers: {
        "x-forwarded-proto": "https",
        host: "transcendence.example.com",
      },
    });
    expect(getRequestOrigin(req)).toBe("https://transcendence.example.com");
  });
});
