function removeFractions(text: string): string {
  // Replace common fraction characters with their decimal equivalents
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

function makeFractionsDecimal(text: string): string {
  // Replace common fraction characters with their decimal equivalents
  return text
    .replace(/1\/2/g, "0.5")
    .replace(/1\/4/g, "0.25")
    .replace(/3\/4/g, "0.75")
    .replace(/1\/3/g, "0.333")
    .replace(/2\/3/g, "0.667");
}

function sumupNumbers(text: string): string {
  // sum up numbers followed by former fractions, e.g. "1 0.5" -> "1.5"
  return text.replace(/(\d+)\s+(0\.\d+)/g, (_, num, frac) => {
    const sum = parseFloat(num) + parseFloat(frac);
    return sum.toString();
  });
}

export function preprocessRawRecipe(raw: string): string {
  raw = raw
    .replace(/<[^>]*>/g, " ") // strip HTML tags
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
    .replace(/\r\n?/g, "\n") // Windows/Mac newlines -> \n
    .replace(/\u00A0/g, ""); // NBSP -> (or use " " if you prefer)
  const text = sumupNumbers(makeFractionsDecimal(removeFractions(raw)));

  const lines = text.split("\n").map(
    (line) =>
      line
        .replace(/[ \t]+/g, " ") // collapse spaces/tabs within the line
        .replace(/\s+$/g, "") // trim end-of-line (keeps leading spaces if any)
  );

  // Optional: normalize common bullets to "-"
  const bulletNormalized = lines.map((line) => line.replace(/^\s*[•·▪◦▢*]\s*/u, "- "));

  // Preserve paragraph breaks: collapse 3+ newlines down to 2
  const joined = bulletNormalized.join("\n");

  return joined
    .replace(/\n{3,}/g, "\n\n") // keep single blank lines
    .trim();
}
