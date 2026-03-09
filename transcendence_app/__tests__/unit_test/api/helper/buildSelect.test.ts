import { buildSelect } from "../../../../src/app/api/recipes/builders";

describe("test buildSelect", () => {
		 test("one valid argument ", () => {
			 expect(buildSelect("id")).toEqual({ id : true});
		 });
		 test("empty", () => {
			 expect(buildSelect("")).toBe(undefined);
		 });
	 }
);

