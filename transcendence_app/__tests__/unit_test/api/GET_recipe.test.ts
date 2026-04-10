import request from "supertest";
import { prisma } from "@/lib/prisma";

describe("GET api/recipes", () => {
  const baseURL = "http://localhost:3000";
  let johndoeId: string;

  beforeAll(async () => {
    const user = await prisma.user.findUnique({
      where: { email: "johndoe@example.com" },
      select: { id: true },
    });
    if (!user) throw new Error("johndoe@example.com not found in test DB — seed first");
    johndoeId = user.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  test("without_specifications", async () => {
    const res = await request(baseURL).get("/api/recipes");
    expect(res.status).toBe(200);
    const recipe = res.body.recipes[0];
    expect(recipe).toHaveProperty("id");
  });

  test("with select", async () => {
    const res = await request(baseURL).get("/api/recipes?fields=id,name");
    expect(res.status).toBe(200);
    const recipe = res.body.recipes[0];
    expect(Object.keys(recipe).length).toBe(3); // id, name + imageExists
  });

  test("with where", async () => {
    const res = await request(baseURL).get("/api/recipes?where_id=1");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes.length).toBe(1);
    expect(recipes[0].id).toBe(1);
    expect(res.body.total).toBe(1);
  });

  test("with two where", async () => {
    const res = await request(baseURL).get(`/api/recipes?where_id=1&where_authorId=${johndoeId}`);
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes.length).toBe(1);
    expect(recipes[0].id).toBe(1);
  });

  test("with where and select", async () => {
    const res = await request(baseURL).get(`/api/recipes?fields=id&where_authorId=${johndoeId}`);
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(Object.keys(recipes[0]).length).toBe(2); // id + imageExists
    expect(recipes[0].id).toBe(1);
  });

  test("with where contains", async () => {
    const res = await request(baseURL).get("/api/recipes?where_descShort_contains=pasta");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes[0].id).toBe(1);
    expect(recipes[0].descShort).toBe("Quick pasta with tomato sauce.");
  });

  test("with case insensitive filter", async () => {
    const res = await request(baseURL).get(
      "/api/recipes?where_descShort_contains=PASTA&where_descShort_mode=insensitive"
    );
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes[0].id).toBe(1);
    expect(recipes[0].descShort).toBe("Quick pasta with tomato sauce.");
  });

  test("with invalid field select", async () => {
    const res = await request(baseURL).get("/api/recipes?fields=ad,name");
    expect(res.status).toBe(400);
    const recipe = res.body.recipes;
    expect(recipe).toBe(undefined);
  });

  test("with invalid where", async () => {
    const res = await request(baseURL).get("/api/recipes?where_wrong_contains=ed");
    expect(res.status).toBe(400);
    const recipe = res.body.recipes;
    expect(recipe).toBe(undefined);
  });

  test("with invalid comparand", async () => {
    const res = await request(baseURL).get("/api/recipes?where_author_wrong=ed");
    expect(res.status).toBe(400);
    const recipe = res.body.recipes;
    expect(recipe).toBe(undefined);
  });

  test("with joinedTable", async () => {
    const res = await request(baseURL).get("/api/recipes?where_dietaries_equals=Vegan");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes[0].id).toBe(1);
  });

  test("with joined table more results", async () => {
    const res = await request(baseURL).get("/api/recipes?where_dietaries_equals=Vegetarian");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes[0].id).toBe(1);
    expect(recipes[1].id).toBe(2);
    expect(recipes[2].id).toBe(4);
    expect(recipes[3].id).toBe(5);
  });

  test("with pagination", async () => {
    const res = await request(baseURL).get("/api/recipes?page=1&pageSize=2");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes.length).toBeLessThanOrEqual(2);
    expect(recipes[0].id).toBe(1);
  });

  test("second page pagination", async () => {
    const res = await request(baseURL).get("/api/recipes?page=2&pageSize=2");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes.length).toBeLessThanOrEqual(2);
    expect(recipes[0].id).toBe(3);
  });

  test("orderby id desc", async () => {
    const res = await request(baseURL).get("/api/recipes?orderByDirection=desc");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;

    for (let i = 1; i < recipes.length; i++) {
      expect(recipes[i - 1].id).toBeGreaterThanOrEqual(recipes[i].id);
    }
  });

  test("orderby name asc", async () => {
    const res = await request(baseURL).get("/api/recipes?orderByField=name&orderByDirection=asc");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;

    for (let i = 1; i < recipes.length; i++) {
      expect(recipes[i - 1].name.localeCompare(recipes[i].name)).toBeLessThanOrEqual(0);
    }
  });
});
