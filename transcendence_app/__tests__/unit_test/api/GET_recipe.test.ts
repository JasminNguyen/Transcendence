import request from "supertest";

/* this test show how the api function work.
 * use console.log(recipe) to see the result from the server
 */
describe("GET api/recipes", () => {
  const baseURL = "http://localhost:3000";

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
    expect(Object.keys(recipe).length).toBe(2);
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
    const res = await request(baseURL).get("/api/recipes?where_id=1&where_author=Seed");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes.length).toBe(1);
    expect(recipes[0].id).toBe(1);
    expect(recipes[0].author).toBe("Seed");
  });

  test("with where and select ", async () => {
    const res = await request(baseURL).get("/api/recipes?fields=id&where_author=Seed");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(Object.keys(recipes[0]).length).toBe(1);
    expect(recipes[0].id).toBe(1);
  });

  test("with where contains", async () => {
    const res = await request(baseURL).get("/api/recipes?where_author_contains=ed");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes[0].id).toBe(1);
    expect(recipes[0].author).toBe("Seed");
  });

  test("with insentivie to case", async () => {
    const res = await request(baseURL).get(
      "/api/recipes?where_author_contains=ED&where_author_mode=insensitive"
    );
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes[0].id).toBe(1);
    expect(recipes[0].author).toBe("Seed");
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

  test("with joinedtable more result", async () => {
    const res = await request(baseURL).get("/api/recipes?where_dietaries_equals=Vegetarian");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes[0].id).toBe(1);
    expect(recipes[1].id).toBe(2);
    expect(recipes[2].id).toBe(4);
    expect(recipes[3].id).toBe(5);
  });

  test("with pagination ", async () => {
    const res = await request(baseURL).get("/api/recipes?page=1&pageSize=2");
    expect(res.status).toBe(200);
    const recipes = res.body.recipes;
    expect(recipes.length).toBeLessThanOrEqual(2);
    expect(recipes[0].id).toBe(1);
  });

  test("second page pagination ", async () => {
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

  /* to do one day 
  test ("with contains with a number", async () => {
    const res = await request(baseURL).get("/api/recipes?where_id_contains=1");
    expect(res.status).toBe(400);
    const recipe = res.body[0];
    expect(recipe).toBe(undefined);
});
*/
});
