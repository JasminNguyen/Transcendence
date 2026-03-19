export function buildImagePrompt(name: string, desc: string | null): string {
  return `Appetizing food photography of ${name}. ${desc ?? ""}. White background, professional lighting.`;
}
