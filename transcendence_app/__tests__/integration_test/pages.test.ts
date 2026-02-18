import request from "supertest";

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


