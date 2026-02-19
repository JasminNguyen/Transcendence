import { buildWhere } from "../../../../src/app/api/recipes/builders";


describe("basic test buildWhere", () => {
	
	//we force the buildWhere to return an object.
	test("one condition", () => {
		const param = new URLSearchParams("where_id=1");
		const result = buildWhere(param);

		expect(result).toEqual({ id: { equals: 1 } });
	});

	test("one greater than condition", () => {
                const param = new URLSearchParams("where_id_gt=1");
		const result = buildWhere(param);

		expect(result).toEqual({ id: { gt: 1 } });
	});
	
	test("several condition", () => {
                const param = new URLSearchParams("where_id_gt=1&where_id_lte=3");
		const result = buildWhere(param);

		expect(result).toEqual({ id: { gt: 1, lte: 3 }});
	});
	
	test("condition on 2 differente field", () => {
                const param = new URLSearchParams("where_name_gt=1&where_id_lte=3");
		const result = buildWhere(param);

		expect(result).toEqual({ name: { gt: 1}, id: { lte: 3}});
	});

	test("string value", () => {
  		const param = new URLSearchParams("where_name=Alice");
  		expect(buildWhere(param)).toEqual({ name: { equals: "Alice" } });
	});
	
	test("contains value", () => {
  		const param = new URLSearchParams("where_name_contains=Al");
  		expect(buildWhere(param)).toEqual({ name: { contains: "Al" } });
	});

	test("empty", () => {
                const param = new URLSearchParams("");
		const result = buildWhere(param);

		expect(result).toEqual(undefined);
	});

	test("unsupported operator throws", () => {
  		const param = new URLSearchParams("where_id_unknown=1");
  		expect(() => buildWhere(param)).toThrow("Unsupported operator");
	});

});


