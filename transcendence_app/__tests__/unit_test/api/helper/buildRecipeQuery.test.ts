import { buildRecipeQuery } from "../../../../src/lib/recipes/client_side/helpers";

describe("buildRecipeQuery — likedOnly", () => {
  test("does not include likedOnly param by default", () => {
    const query = buildRecipeQuery({});
    expect(query).not.toContain("likedOnly");
  });

  test("includes likedOnly=true when flag is set", () => {
    const query = buildRecipeQuery({ likedOnly: true });
    expect(query).toContain("likedOnly=true");
  });

  test("does not include likedOnly when explicitly false", () => {
    const query = buildRecipeQuery({ likedOnly: false });
    expect(query).not.toContain("likedOnly");
  });

  test("combines likedOnly with other params", () => {
    const query = buildRecipeQuery({
      fields: ["id", "name"],
      likedOnly: true,
      pagination: { page: 2, pageSize: 5 },
    });
    expect(query).toContain("likedOnly=true");
    expect(query).toContain("fields=id%2Cname");
    expect(query).toContain("page=2");
    expect(query).toContain("pageSize=5");
  });

  test("includes friendId when provided", () => {
    const query = buildRecipeQuery({ friendId: "friend-123" });
    expect(query).toContain("friendId=friend-123");
  });
});
