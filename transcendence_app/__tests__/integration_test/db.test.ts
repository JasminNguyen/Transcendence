import request from "supertest";


describe("test_db", () => {
  test("recipes db not empty", async () => {
    const res = await request("http://localhost:3000").get("/api/recipes");
    expect(res.status).toBe(200);
    const { recipes, total } = res.body;
    expect(recipes.length).toBeGreaterThan(0);
    expect(total).toBe(recipes.length);
  });                                                                                                                 
});  

describe("test_db", () => {
  test("recipes db not empty", async () => {
    const res = await request("http://localhost:3000").get("/api/users");
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });                                                                                                                 
});  

describe("test_db", () => {
  test("ingredient db is not empty", async () => {
    const res = await request("http://localhost:3000").get("/api/recipeIngredients");
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });                                                                                                                 
});  


