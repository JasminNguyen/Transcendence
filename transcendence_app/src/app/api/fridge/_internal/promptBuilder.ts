export const SYSTEM_PROMPT =
  "You are a creative chef. Analyze the fridge photos provided, identify the visible ingredients, and generate one recipe using them. Format your response with: a recipe name, a bullet list of ingredients with quantities, and numbered steps.";

/**
 * Builds a user prompt from time preference, dietary restrictions, and style tags.
 *
 * @param timeOption - Requested recipe speed preference.
 * @param dietaries - Dietary constraints that must be respected.
 * @param tags - Optional style tags chosen by the user.
 * @returns Prompt text appended to the vision task instructions.
 */
export function buildUserPromptText({
  timeOption,
  dietaries,
  tags,
}: {
  timeOption: string;
  dietaries: string[];
  tags: string[];
}): string {
  const timeInstruction =
    timeOption === "fast"
      ? "The recipe must be ready in under 30 minutes."
      : "Time is not a constraint — feel free to suggest an elaborate dish.";

  const dietaryInstruction =
    dietaries.length > 0
      ? `The user follows these dietary restrictions: ${dietaries.join(", ")}. Respect them strictly.`
      : "";

  const tagInstruction =
    tags.length > 0 ? `The recipe style should match: ${tags.join(", ")}.` : "";

  return `${timeInstruction} ${dietaryInstruction} ${tagInstruction} Please generate a recipe based on what you see.`;
}
