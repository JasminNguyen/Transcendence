//POST -api/uploads/recipe -> uploads a recipe image file and returns the URL of the uploaded image
//DELETE -api/uploads/recipe?recipeId=X -> deletes the last image of a recipe

import { NextResponse } from "next/server";
import uploadFile from "@/lib/uploadFile";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";
import { unlink } from "fs/promises";
import path from "node:path";

const allowedRecipeMimeTypes = new Set(["image/webp", "image/jpeg", "image/png"]);
const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/* the data that request_valid() can return*/
type ValidRequest =
  | { file: File; kind: string; normalizedRecipeId: string; sanitizedRecipeId: number }
  | NextResponse;

/* the request_valid function is responsible for validating the incoming HTTP request for uploading a recipe image. It checks if the required fields (file, kind, and recipeId) are present in the form data, ensures that the uploaded file does not exceed the maximum allowed size, validates the recipeId format, and verifies that the kind of upload is correct (in this case, "recipe_image"). If any of these validations fail, it returns an appropriate error response. If all validations pass, it returns an object containing the uploaded file and relevant information for further processing in the POST handler.*/
async function request_valid(request: Request): Promise<ValidRequest> {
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
      { error: "File is too large. Maximum size is 10 MB." },
      { status: 400 }
    );
  }
  if (!/^\d+$/.test(recipeId)) {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }

  const sanitizedRecipeId = Number.parseInt(recipeId, 10);

  if (!Number.isInteger(sanitizedRecipeId) || sanitizedRecipeId <= 0) {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }

  const normalizedRecipeId = String(sanitizedRecipeId);

  if (kind !== "recipe_image") {
    return NextResponse.json({ error: "Invalid kind for recipe upload" }, { status: 400 });
  }

  if (!allowedRecipeMimeTypes.has(file.type)) {
    return NextResponse.json(
      { error: "Invalid recipe image file type. Allowed types: WEBP, JPEG, PNG" }, //only webp for now
      { status: 400 }
    );
  }
  return { file, kind, normalizedRecipeId, sanitizedRecipeId };
}

/**
 * brief - a helper function that is called after successfully uploading a recipe image file. It creates a new record in the database for the uploaded recipe image, including details such as the URL, size, and association with the corresponding recipe. Additionally, it updates the image count for the associated recipe to reflect the newly uploaded image. This function helps maintain accurate records of uploaded assets and their relationships to recipes in the database.
 * @param url
 * @param sizeBytes
 * @param recipeImageIndex
 * @param sanitizedRecipeId
 */
async function create_and_update_recipe_image_record(
  url: string,
  sizeBytes: number,
  recipeImageIndex: number,
  sanitizedRecipeId: number
) {
  await prisma.asset.create({
    // After successfully uploading the file, create a new asset record in the database to store information about the uploaded file, such as its URL, MIME type, size, and association with the recipe. This allows the application to keep track of all uploaded assets and their relationships to recipes in the database.
    data: {
      kind: "RECIPE_IMAGE",
      storageKey: url,
      url: url,
      mimeType: "image/webp",
      sizeBytes: sizeBytes,
      width: 1024,
      height: 1024,
      sortOrder: recipeImageIndex,
      recipe: {
        connect: { id: sanitizedRecipeId },
      },
    },
  });

  await prisma.recipe.update({
    // After successfully uploading the file and creating the asset record, update the recipe's image count in the database by incrementing it by 1 to reflect the newly uploaded image. This ensures that the recipe's image count is accurate and can be used for future uploads to determine the correct index for naming subsequent images associated with the same recipe.
    where: { id: sanitizedRecipeId },
    data: { imageCount: recipeImageIndex + 1 },
  });
}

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
  const validated_request = await request_valid(request);
  if (validated_request instanceof NextResponse) {
    return validated_request;
  }
  const { file, kind, normalizedRecipeId, sanitizedRecipeId } = validated_request;

  try {
    // Only the owner of a recipe may upload images for it.
    const recipe = await prisma.recipe.findFirst({
      where: {
        id: sanitizedRecipeId,
        authorId: user.id,
      },
      select: { id: true, imageCount: true },
    });

    if (!recipe) {
      return NextResponse.json({ error: "Recipe not found or not owned by user" }, { status: 404 });
    }

    const recipeImageIndex = recipe.imageCount ?? 0; // determine the index for naming the uploaded image file based on the current image count for the recipe. If the image count is null or undefined, it defaults to 0, meaning that this will be the first image uploaded for the recipe. This index is used to create a unique file name for each uploaded image associated with the recipe (e.g., "0.webp", "1.webp", etc.) and helps keep track of how many images have been uploaded for that recipe in the database.

    const uploadResult = await uploadFile(
      file,
      user.id,
      kind,
      normalizedRecipeId,
      recipeImageIndex
    ); // Call the uploadFile function to handle the file upload process, passing the necessary parameters including the uploaded file, user ID, kind of upload, and recipe ID

    if (uploadResult.kind !== "recipe_image") {
      throw new Error("Unexpected upload result kind for recipe image");
    }

    await create_and_update_recipe_image_record(
      uploadResult.url,
      uploadResult.sizeBytes,
      recipeImageIndex,
      sanitizedRecipeId
    ); // After successfully uploading the file, this function is called to create a new record in the database for the uploaded recipe image and update the image count for the associated recipe. It takes the sanitized recipe ID and the URL of the uploaded image as parameters to perform these database operations.
    return NextResponse.json({ message: "File uploaded successfully", url: uploadResult.url });
  } catch (error) {
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const recipeIdParam = searchParams.get("recipeId");
  if (!recipeIdParam || !/^\d+$/.test(recipeIdParam)) {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }
  const recipeId = parseInt(recipeIdParam, 10);

  try {
    const recipe = await prisma.recipe.findFirst({
      where: { id: recipeId, authorId: user.id },
      select: { id: true, imageCount: true },
    });

    if (!recipe) {
      return NextResponse.json({ error: "Recipe not found or not owned by user" }, { status: 404 });
    }

    const imageCount = recipe.imageCount ?? 0;
    if (imageCount === 0) {
      return NextResponse.json({ error: "No images to delete" }, { status: 400 });
    }

    const lastIndex = imageCount - 1;

    await prisma.asset.deleteMany({
      where: { recipeId, sortOrder: lastIndex },
    });

    await prisma.recipe.update({
      where: { id: recipeId },
      data: { imageCount: lastIndex },
    });

    const filePath = path.join(
      process.cwd(),
      "public",
      "recipes",
      String(recipeId),
      `${lastIndex}.webp`
    );
    try {
      await unlink(filePath);
    } catch {
      // file may already be gone, continue
    }

    return NextResponse.json({ message: "Image deleted successfully" });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete image" }, { status: 500 });
  }
}
