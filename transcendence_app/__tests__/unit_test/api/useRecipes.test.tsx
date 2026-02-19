/**
 * @jest-environment jsdom
 */

import { useRecipes } from "../../../src/lib/recipes/client_side/useRecipes";
import React from "react";
import { render, screen } from "@testing-library/react";


function TestComponent() {
  const { recipes, loading, error } = useRecipes({});
  
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error</div>;

  return (
    <div data-testid="recipes-count">{recipes.length}</div>
  );
}


describe("useRecipes test", () => {
	test("renders recipes count", async () => {
		render(<TestComponent />);
	        const count = await screen.findByTestId("recipes-count");
		console.log(count);
	});	
});
