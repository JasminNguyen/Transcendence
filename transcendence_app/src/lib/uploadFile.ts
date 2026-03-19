import { mkdir, writeFile } from "fs/promises";
import path from "node:path";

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
  kind: string
): Promise<{ url: string }> {
  //read file into buffer)
  const arrayBuffer = await file.arrayBuffer(); // Read the file as an ArrayBuffer which is binary data
  const buffer = Buffer.from(arrayBuffer); // Convert the ArrayBuffer to a Node.js Buffer (which is a more suitable format for file operations in Node.js)

  //decide where to store it
  let uploadDirectory = ""; //where to upload on the local filesystem
  let publicPath = ""; // how the browser accesses the file -> need url
  if (kind === "avatar") {
    uploadDirectory = path.join(process.cwd(), "public", "uploads", "avatars"); // Define the directory where uploaded avatar files will be stored (e.g., "public/uploads/avatars" within the project directory)
    publicPath = "/uploads/avatars";
  } else if (kind === "recipe_image") {
    uploadDirectory = path.join(process.cwd(), "public", "uploads", "recipes"); // Define the directory where uploaded recipe image files will be stored (e.g., "public/uploads/recipes" within the project directory)
    publicPath = "/uploads/recipes";
  } else {
    throw new Error("Invalid kind specified for file upload"); // Throw an error if the "kind" parameter does not match any expected values (e.g., "avatar" or "recipe_image")
  }
  const fileName = `${userId}_${Date.now()}_${file.name}`; // Create a unique file name using the user ID, current timestamp, and original file name to avoid naming conflicts and ensure that each uploaded file has a distinct name
  const filePath = path.join(uploadDirectory, fileName); // Create a unique file path by combining the upload directory and the unique file name, which will be used to save the file on the server

  //make sure the dir exists
  await mkdir(uploadDirectory, { recursive: true });

  //save the bytes
  await writeFile(filePath, buffer); // Write the file to the specified path using the Buffer containing the file's binary data

  return { url: `${publicPath}/${fileName}` }; // Return the URL where the uploaded file can be accessed (e.g., "/uploads/avatars/unique_file_name.jpg")
}
