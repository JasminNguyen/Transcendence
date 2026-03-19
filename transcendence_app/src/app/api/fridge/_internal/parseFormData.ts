export interface FridgeFormData {
  timeOption: string;
  tags: string[];
  imageFiles: File[];
}

export async function parseFridgeFormData(req: Request): Promise<FridgeFormData> {
  const formData = await req.formData();
  const timeOption = formData.get("timeOption") as string;
  const tagsRaw = formData.get("tags") as string | null;
  const tags = tagsRaw ? tagsRaw.split(",").map((t) => t.trim()) : [];
  const imageFiles = formData.getAll("images") as File[];
  return { timeOption, tags, imageFiles };
}
