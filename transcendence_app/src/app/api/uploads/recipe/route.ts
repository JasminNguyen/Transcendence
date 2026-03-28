//POST -api/uploads/recipe -> uploads a recipe image file and returns the URL of the uploaded image

import { NextResponse } from "next/server";
import uploadFile from "@/lib/uploadFile";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";

const allowedRecipeMimeTypes = new Set(["image/webp", "image/jpeg", "image/png"]);
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * brief - handles the POST request to upload a recipe image file. It checks if the user is authenticated, retrieves the uploaded file and the "kind" field from the form data, and then calls the uploadFile function to handle the actual file upload process. The function returns a JSON response indicating whether the upload was successful or if there were any errors during the process.
 * @param request - the incoming HTTP request object that contains the form data with the uploaded file and the "kind" field. The function extracts the necessary information from the request to perform the file upload.
 * @returns - a JSON response indicating the result of the file upload operation. If the upload is successful, it returns a message and the URL of the uploaded file. If there are errors (e.g., unauthorized access, missing fields, or upload failure),
 * it returns an appropriate error message and status code.
 * **/

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized! User not logged in" }, { status: 401 });
  }
  const formData = await request.formData();
  const file = formData.get("file") as File | null; // Get the uploaded file from the form data
  const kind = formData.get("kind") as string | null; // Get the "kind" field from the form data to determine the type of upload (e.g., "recipe_image")
  const recipeId = formData.get("recipeId") as string | null; // Get the "recipeId" field from the form data to associate the uploaded image with a specific recipe

  if (!file || !kind || !recipeId) {
    return NextResponse.json(
      { error: "Missing file, kind, or recipeId in the request" },
      { status: 400 }
    );
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File is too large. Maximum size is 5 MB." },
      { status: 400 }
    );
  }
  if (!/^\d+$/.test(recipeId)) {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }

  const sanatizedRecipeId = Number.parseInt(recipeId, 10);

  if (!Number.isInteger(sanatizedRecipeId) || sanatizedRecipeId <= 0) {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }

  const normalizedRecipeId = String(sanatizedRecipeId);

  if (kind !== "recipe_image") {
    return NextResponse.json({ error: "Invalid kind for recipe upload" }, { status: 400 });
  }

  if (!allowedRecipeMimeTypes.has(file.type)) {
    return NextResponse.json(
      { error: "Invalid recipe image file type. Allowed types: WEBP, JPEG, PNG" }, //only webp for now
      { status: 400 }
    );
  }

  try {
    // Retrieve the recipe from the database using the sanatized recipe ID to ensure that the recipe exists and to get the current image count for that recipe, which will be used to determine the index for naming the uploaded image file
    const recipe = await prisma.recipe.findUnique({
      where: { id: sanatizedRecipeId }, //find recipe by id
      select: { id: true, imageCount: true }, // what does this do: it specifies that only the "id" and "imageCount" fields of the recipe should be retrieved from the database, which can help optimize the query by only fetching the necessary data for the file upload process
    });

    if (!recipe) {
      return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
    }

    const recipeImageIndex = recipe.imageCount ?? 0; // determine the index for naming the uploaded image file based on the current image count for the recipe. If the image count is null or undefined, it defaults to 0, meaning that this will be the first image uploaded for the recipe. This index is used to create a unique file name for each uploaded image associated with the recipe (e.g., "0.webp", "1.webp", etc.) and helps keep track of how many images have been uploaded for that recipe in the database.

    const uploadResult = await uploadFile(
      file,
      user.id,
      kind,
      normalizedRecipeId,
      recipeImageIndex
    ); // Call the uploadFile function to handle the file upload process, passing the necessary parameters including the uploaded file, user ID, kind of upload, and recipe ID

    await prisma.asset.create({
      // After successfully uploading the file, create a new asset record in the database to store information about the uploaded file, such as its URL, MIME type, size, and association with the recipe. This allows the application to keep track of all uploaded assets and their relationships to recipes in the database.
      data: {
        kind: "RECIPE_IMAGE",
        storageKey: uploadResult.url,
        url: uploadResult.url,
        mimeType: "image/webp",
        sizeBytes: uploadResult.sizeBytes,
        width: 1024,
        height: 1024,
        sortOrder: recipeImageIndex,
        recipe: {
          connect: { id: sanatizedRecipeId },
        },
      },
    });

    await prisma.recipe.update({
      // After successfully uploading the file and creating the asset record, update the recipe's image count in the database by incrementing it by 1 to reflect the newly uploaded image. This ensures that the recipe's image count is accurate and can be used for future uploads to determine the correct index for naming subsequent images associated with the same recipe.
      where: { id: sanatizedRecipeId },
      data: { imageCount: recipeImageIndex + 1 },
    });

    return NextResponse.json({ message: "File uploaded successfully", url: uploadResult.url });
  } catch (error) {
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
  }
}
