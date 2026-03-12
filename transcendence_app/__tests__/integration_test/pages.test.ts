import request from "supertest";

async function loginAs(username_email: string, password: string): Promise<string> {
  const res = await request("http://localhost:3000")
    .post("/api/login")
    .send({ username_email, password });
  return res.headers["set-cookie"][0];
}

describe("Landing Page", () => {
  test("returns 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/");
    expect(res.status).toBe(200);
  });
});

describe("Registration Page", () => {
	test("return 200 OK", async () => {
	  const res = await request ("http://localhost:3000").get("/registration");
    expect(res.status).toBe(200);
	});
});

describe("Login Page", () => {
	test("return 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/login");
    expect(res.status).toBe(200);
  });
});

describe("Terms and Conditions Page", () => {
  test("return 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/termsAndConditions");
    expect(res.status).toBe(200);
  });
});

describe("Privacy Policy Page", () => {
  test("return 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/privacyPolicy");
    expect(res.status).toBe(200);
  });
});

// without connection return a redirection
describe("userDashboard Page", () => {

	test("return 307 cause not connected", async () => {
    const res = await request("http://localhost:3000").get("/userDashboard");
    expect(res.status).toBe(307);
  });

	test("return 200 when logged in ", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000")
      .get("/userDashboard")
      .set("Cookie", cookie);
    expect(res.status).toBe(200);
  });
});
// without connection return a redirection
describe("profile Page", () => {

	test("return 307 cause not connected", async () => {
    const res = await request("http://localhost:3000").get("/userDashboard/profile");
    expect(res.status).toBe(307);
  });

	test("return 200 when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000")
      .get("/userDashboard/profile")
      .set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.text).toContain("User Profile");
    expect(res.text).toContain("alice@example.com");
  });
});

describe("browes recipes Page", () => {

	test("return 307 cause not connected", async () => {
    const res = await request("http://localhost:3000").get("/recipeBrowser");
    expect(res.status).toBe(307);
  });

	test("return 200 when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000")
      .get("/recipeBrowser")
      .set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.text).not.toContain("error_in_the_page");
  });

});

describe("recipe detail Page", () => {

  test("return 307 cause not connected", async () => {
    const res = await request("http://localhost:3000").get("/recipe/1");
    expect(res.status).toBe(307);
  });

  test("return 200 with a valid recipe id when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000")
      .get("/recipe/1")
      .set("Cookie", cookie);
    expect(res.status).toBe(200);
  });

  test("recipe/1 body does not contain an error message when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000")
      .get("/recipe/1")
      .set("Cookie", cookie);
    expect(res.text).not.toContain("error_in_the_page");
  });
});



