export async function processImages(imageFiles: File[]) {
  return Promise.all(
    imageFiles.map(async (file) => {
      const b64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      return {
        type: "image_url" as const,
        image_url: { url: `data:${file.type};base64,${b64}` },
      };
    })
  );
}
