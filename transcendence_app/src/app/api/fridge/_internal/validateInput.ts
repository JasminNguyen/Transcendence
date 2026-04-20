import { FridgeFormData } from "./parseFormData";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 2;
const VALID_TIME_OPTIONS = ["fast", "full"];
const MAX_TAGS = 10;
const MAX_TAG_LENGTH = 50;

export function validateFridgeInput(
  data: FridgeFormData
): { error: string; status: number } | null {
  const { imageFiles, timeOption, tags } = data;

  if (imageFiles.length === 0)
    return { error: "No images provided", status: 400 };

  if (imageFiles.length > MAX_FILES)
    return { error: `Maximum ${MAX_FILES} images allowed`, status: 400 };

  for (const file of imageFiles) {
    if (!ALLOWED_TYPES.includes(file.type))
      return { error: `Invalid file type: ${file.type}`, status: 400 };
    if (file.size > MAX_FILE_SIZE)
      return { error: "Each image must be under 5 MB", status: 400 };
  }

  if (!VALID_TIME_OPTIONS.includes(timeOption))
    return { error: "Invalid time option", status: 400 };

  if (tags.length > MAX_TAGS)
    return { error: `Maximum ${MAX_TAGS} tags allowed`, status: 400 };

  const TAG_SAFE = /^[a-zA-Z0-9 _\-éèêàùûîïôœç]+$/;
  for (const tag of tags) {
    if (tag.length > MAX_TAG_LENGTH)
      return { error: `Tag too long: max ${MAX_TAG_LENGTH} characters`, status: 400 };
    if (!TAG_SAFE.test(tag))
      return { error: "Tag contains invalid characters", status: 400 };
  }

  return null;
}
