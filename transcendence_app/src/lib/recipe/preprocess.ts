function removeFractions(text: string): string {
  // Replace common fraction characters with their decimal equivalents
  return text.replace(/½/g, "0.5")
			 .replace(/¼/g, "0.25")
			 .replace(/¾/g, "0.75")
			 .replace(/⅓/g, "0.333")
			 .replace(/⅔/g, "0.667")
			 .replace(/⅛/g, "0.125")
			 .replace(/⅜/g, "0.375")
			 .replace(/⅝/g, "0.625")
			 .replace(/⅞/g, "0.875");
}

export function preprocessRawRecipe(raw: string): string {
  const text = removeFractions(raw)
    .replace(/\r\n?/g, "\n")        // Windows/Mac newlines -> \n
    .replace(/\u00A0/g, "");        // NBSP -> (or use " " if you prefer)

  const lines = text
    .split("\n")
    .map(line =>
      line
        .replace(/[ \t]+/g, " ")     // collapse spaces/tabs within the line
        .replace(/\s+$/g, "")        // trim end-of-line (keeps leading spaces if any)
    );

  // Optional: normalize common bullets to "-"
  const bulletNormalized = lines.map(line =>
    line.replace(/^\s*[•·▪◦▢]\s*/u, "- ")
  );

  // Preserve paragraph breaks: collapse 3+ newlines down to 2
  const joined = bulletNormalized.join("\n");

  return joined
    .replace(/\n{3,}/g, "\n\n")     // keep single blank lines
    .trim();
}
