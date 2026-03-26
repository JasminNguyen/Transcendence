export type DraftIssue = {
  code: string;
  message: string;
  severity: "info" | "warning" | "error";
};

export type DraftIngredient = {
  originalLine: string;
  quantityRaw: string | null;
  unitRaw: string | null;
  nameRaw: string | null;
  noteRaw: string | null;
  parseStatus: string;
  confidence: number | null;
  resolvedUnitId?: number | null; // populated post-parsing by resolving unitRaw against known units
};

export type DraftStep = {
  text: string;
  confidence: number | null;
};

export type DraftRecipe = {
  meta: {
    title: string | null;
    servings: string | null;
    time: string | null;
    descShort: string | null;
  };
  ingredients: DraftIngredient[];
  steps: DraftStep[];
  issues: DraftIssue[];
  confidence: number;
};

export type DraftGenerationResult = {
  draft: DraftRecipe;
  model: string;
  promptVersion: string;
  providerResponseMeta: Record<string, unknown>;
  rejected?: true;
};

export type DraftStreamEvent =
  | { type: "delta"; text: string }
  | { type: "complete"; draftId: string }
  | { type: "error"; code: string; message: string };
