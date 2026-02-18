import request from "supertest";

describe("hello_world", () => {
	test("working test ", () => {
		expect (1+1).toBe(2);
	});
});



describe("Landing Page", () => {
  test("returns 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/");
    expect(res.status).toBe(200);
  });
});
