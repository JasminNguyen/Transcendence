/**
 * JSON schema for OpenAI structured output mode (strict: true).
 * Passed as the `text.format.schema` field in the Responses API request.
 * Must stay in sync with the DraftRecipe type in draftGenerator.types.ts.
 */
export const DRAFT_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    meta: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: ["string", "null"] },
        servings: { type: ["string", "null"] },
        time: { type: ["string", "null"] },
        descShort: { type: ["string", "null"] },
      },
      required: ["title", "servings", "time", "descShort"],
    },
    ingredients: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          originalLine: { type: "string" },
          quantityRaw: { type: ["string", "null"] },
          unitRaw: { type: ["string", "null"] },
          nameRaw: { type: ["string", "null"] },
          noteRaw: { type: ["string", "null"] },
          parseStatus: { type: "string" },
          confidence: { type: ["number", "null"] },
        },
        required: [
          "originalLine",
          "quantityRaw",
          "unitRaw",
          "nameRaw",
          "noteRaw",
          "parseStatus",
          "confidence",
        ],
      },
    },
    steps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          text: { type: "string" },
          confidence: { type: ["number", "null"] },
        },
        required: ["text", "confidence"],
      },
    },
    issues: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          code: { type: "string" },
          message: { type: "string" },
          severity: { type: "string" },
        },
        required: ["code", "message", "severity"],
      },
    },
    confidence: { type: "number" },
  },
  required: ["meta", "ingredients", "steps", "issues", "confidence"],
};
