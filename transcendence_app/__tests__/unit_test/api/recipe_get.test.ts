import request from "supertest";

describe("GET api/recipes", () => {
	const baseURL = "http://localhost:3000";

	test ("select
