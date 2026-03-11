import request from "supertest";

describe("GET api/recipes", () => {

	const baseURL = "http://localhost:3000";

	test ("without_specifications", async () => {
		const res = await request(baseURL).get("/api/recipeIngredients");
		expect(res.status).toBe(200);
		const recipe_ingredients = res.body[0];
		expect(recipe_ingredients).toHaveProperty("id");
		expect(recipe_ingredients).toHaveProperty("recipeId");
	});


  test ("where recipe id", async () => {
    const res = await request(baseURL).get("/api/recipeIngredients?where_recipeId=1");
    expect(res.status).toBe(200);
    const recipe_ingredients = res.body[0];
    expect(recipe_ingredients).toHaveProperty("id");
    expect(recipe_ingredients).toHaveProperty("recipeId");
    expect (res.body.length).toBe(6);
  });


});
