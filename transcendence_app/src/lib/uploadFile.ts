import { mkdir, writeFile } from "fs/promises";
import path from "node:path";
import sharp from "sharp";
/**
 * brief - a function that handles the file upload process. It takes a File object, the user ID of the uploader, and a string indicating the type of file being uploaded (e.g., "avatar"). The function is responsible for uploading the binary data of the file to a storage service or server and returning an object containing the URL where the uploaded file can be accessed. The implementation details of how the file is uploaded and where it is stored are abstracted away in this function.
 * @param file
 * @param userId
 * @param kind
 * @returns - an object containing the URL of the uploaded file, which can be used to access the file after it has been successfully uploaded.
 */
export default async function uploadFile(
  file: File,
  userId: string,
  kind: string,
  recipeId?: string, // which recipe (what kind of recipe image is this for?)
  recipeImageIndex?: number // which image for the recipe (e.g., 0 for the first image, 1 for the second, etc.)
): Promise<{ url: string; sizeBytes: number }> {
  //read file into buffer)
  const arrayBuffer = await file.arrayBuffer(); // Read the file as an ArrayBuffer which is binary data
  const buffer = Buffer.from(arrayBuffer); // Convert the ArrayBuffer to a Node.js Buffer (which is a more suitable format for file operations in Node.js)

  //decide where to store it
  let uploadDirectory = ""; //where to upload on the local filesystem
  let publicPath = ""; // how the browser accesses the file -> need url
  let fileName = ""; //the name of the file to be stored on the server

  if (kind === "recipe_image" && recipeId) {
    //if recipe image, store in public/recipes
    //make sure recipeId is provided when kind is "recipe_image" to avoid errors in path construction.
    if (recipeImageIndex === undefined) {
      throw new Error("recipeImageIndex is required for recipe_image uploads");
    }
    uploadDirectory = path.join(process.cwd(), "public", "recipes", recipeId); // Define the directory where uploaded recipe image files will be stored (e.g., "public/recipes/{recipeId}" within the project directory)
    publicPath = `/recipes/${recipeId}`;
    fileName = `${recipeImageIndex}.webp`; //create name for file based on the number of existing images for the recipe (e.g., "0.webp", "1.webp", etc.)
  } else if (kind === "avatar") {
    //if avatar, store in public/uploads/avatars
    uploadDirectory = path.join(process.cwd(), "public", "uploads", "avatars"); // Define the directory where uploaded avatar files will be stored (e.g., "public/uploads/avatars" within the project directory)
    publicPath = "/uploads/avatars";

    const extension =
      file.type === "image/png"
        ? "png"
        : file.type === "image/jpeg"
          ? "jpg"
          : file.type === "image/webp"
            ? "webp"
            : file.type === "image/gif"
              ? "gif"
              : "bin";

    fileName = `${userId}_${Date.now()}.${extension}`; // Create a unique file name for the uploaded avatar by combining the user ID and the current timestamp (e.g., "userId_timestamp.extension") to avoid naming conflicts and ensure that each uploaded file has a distinct name.
  } else {
    throw new Error("Invalid kind specified for file upload"); // Throw an error if the "kind" parameter does not match any expected values (e.g., "avatar" or "recipe_image")
  }
  const filePath = path.join(uploadDirectory, fileName); // Create a unique file path by combining the upload directory and the unique file name, which will be used to save the file on the server

  //make sure the dir exists
  await mkdir(uploadDirectory, { recursive: true });

  let processedBuffer; // Process the file based on its type (e.g., if it's a recipe image, convert it to WebP format with a quality of 80 using the Sharp library; otherwise, use the original buffer without modification)
  if (kind === "recipe_image") {
    processedBuffer = await sharp(buffer)
      .resize(1024, 1024, { position: "center", fit: "cover" })
      .webp({ quality: 80 })
      .toBuffer();
  } else {
    processedBuffer = buffer;
  }
  //save the bytes
  await writeFile(filePath, processedBuffer); // Write the file to the specified path using the processed buffer

  return {
    url: `${publicPath}/${fileName}`,
    sizeBytes: processedBuffer.length,
  }; // Return the URL where the uploaded file can be accessed (e.g., "/uploads/avatars/unique_file_name.jpg") and the size of the uploaded file in bytes, which can be useful for tracking storage usage or displaying file information to the user.
}
