/**
 * Raw recipe text pre-processor.
 * Normalises Unicode fractions, strips HTML entities, collapses whitespace,
 * normalises bullet characters, and preserves paragraph structure.
 * Output is fed directly into the AI prompt and the heuristic parser.
 */

/**
 * Replaces Unicode fraction characters (½, ¼, ¾, etc.) with decimal equivalents.
 * Runs before makeFractionsDecimal so the two passes can be combined cleanly.
 * @param text Raw recipe text potentially containing Unicode fraction glyphs.
 * @returns Text with Unicode fractions replaced by decimal strings.
 */
function removeFractions(text: string): string {
  return text
    .replace(/½/g, "0.5")
    .replace(/¼/g, "0.25")
    .replace(/¾/g, "0.75")
    .replace(/⅓/g, "0.333")
    .replace(/⅔/g, "0.667")
    .replace(/⅛/g, "0.125")
    .replace(/⅜/g, "0.375")
    .replace(/⅝/g, "0.625")
    .replace(/⅞/g, "0.875");
}

/**
 * Replaces ASCII slash-fractions (1/2, 1/4, 3/4, 1/3, 2/3) with decimal equivalents.
 * @param text Text already processed by removeFractions.
 * @returns Text with ASCII fractions replaced by decimal strings.
 */
function makeFractionsDecimal(text: string): string {
  return text
    .replace(/(?<!\d)1\/2(?!\d)/g, "0.5")
    .replace(/(?<!\d)1\/4(?!\d)/g, "0.25")
    .replace(/(?<!\d)3\/4(?!\d)/g, "0.75")
    .replace(/(?<!\d)1\/3(?!\d)/g, "0.333")
    .replace(/(?<!\d)2\/3(?!\d)/g, "0.667");
}

/**
 * Collapses "integer + decimal" pairs that result from fraction normalisation.
 * E.g. "1 0.5" (originally "1½") becomes "1.5".
 * @param text Text processed by both fraction passes.
 * @returns Text with adjacent integer-decimal pairs summed into a single number.
 */
function sumupNumbers(text: string): string {
  return text.replace(/(\d+)\s+(0\.\d+)/g, (_, num, frac) => {
    const sum = parseFloat(num) + parseFloat(frac);
    return sum.toString();
  });
}

/**
 * Full pre-processing pipeline for pasted or imported recipe text.
 * Strips HTML tags and entities, normalises newlines and whitespace,
 * converts fractions to decimals, normalises bullets to "-",
 * and collapses runs of blank lines.
 * @param raw Raw user-provided recipe text (may contain HTML, Unicode fractions, Windows newlines).
 * @returns Cleaned, normalised plain text suitable for AI ingestion and heuristic parsing.
 */
export function preprocessRawRecipe(raw: string): string {
  raw = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
    .replace(/\r\n?/g, "\n")
    .replace(/\u00A0/g, " ");
  const text = sumupNumbers(makeFractionsDecimal(removeFractions(raw)));

  const lines = text.split("\n").map((line) => line.replace(/[ \t]+/g, " ").replace(/\s+$/g, ""));

  const bulletNormalized = lines.map((line) => line.replace(/^\s*[•·▪◦▢*]\s*/u, "- "));

  const joined = bulletNormalized.join("\n");

  return joined.replace(/\n{3,}/g, "\n\n").trim();
}
