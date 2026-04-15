import request from "supertest";
import { prisma } from "@/lib/prisma";

const baseURL = "http://localhost:3000";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/passwordChange", () => {
  const id = Date.now();
  const user = {
    email: `pwchange${id}@example.com`,
    username: `pwchange${id}`,
    name: "Pw Change",
    password: "oldpass123",
  };

  const newPassword = "newpass123";
  let cookie = "";

  test("setup: create user + login", async () => {
    await request(baseURL).post("/api/users").send(user);

    await prisma.user.update({
      where: { username: user.username },
      data: { emailVerified: true },
    });

    const loginRes = await request(baseURL).post("/api/login").send({
      username_email: user.username,
      password: user.password,
    });

    expect(loginRes.status).toBe(200);
    cookie = loginRes.headers["set-cookie"]?.[0] ?? "";
    expect(cookie).toContain("session=");
  });

  test("changes password successfully", async () => {
    const res = await request(baseURL).post("/api/passwordChange").set("Cookie", cookie).send({
      username: user.username, // remove if your API no longer needs it
      currentPassword: user.password,
      newPassword,
      confirmPassword: newPassword,
    });

    expect(res.status).toBe(200);
  });

  test("old password no longer works", async () => {
    const res = await request(baseURL).post("/api/login").send({
      username_email: user.username,
      password: user.password,
    });

    expect(res.status).toBe(401);
  });

  test("new password works", async () => {
    const res = await request(baseURL).post("/api/login").send({
      username_email: user.username,
      password: newPassword,
    });

    expect(res.status).toBe(200);
  });
});
