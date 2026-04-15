//POST - api/uploads/avatar

import { NextResponse } from "next/server";
import uploadFile from "@/lib/uploadFile";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { logger } from "@/lib/logger";

const allowedAvatarMimeTypes = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * brief - handles the POST request to upload an avatar image file. It checks if the user is authenticated, retrieves the uploaded file and the "kind" field from the form data, and then calls the uploadFile function to handle the actual file upload process. The function returns a JSON response indicating whether the upload was successful or if there were any errors during the process.
 * @param request - the incoming HTTP request object that contains the form data with the uploaded file and the "kind" field. The function extracts the necessary information from the request to perform the file upload.
 * @returns - a JSON response indicating the result of the file upload operation. If the upload is successful, it returns a message and the URL of the uploaded file. If there are errors (e.g., unauthorized access, missing fields, or upload failure), it returns an appropriate error message and status code.
 */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized! User not logged in" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null; // Get the uploaded file from the form data
  const kind = formData.get("kind") as string | null; // Get the "kind" field from the form data to determine the type of upload (e.g., "avatar")

  if (!file || !kind) {
    return NextResponse.json({ error: "Missing file or kind in the request" }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File is too large. Maximum size is 10 MB." },
      { status: 400 }
    );
  }

  if (kind !== "avatar") {
    return NextResponse.json({ error: "Invalid kind for avatar upload" }, { status: 400 });
  }

  if (!allowedAvatarMimeTypes.has(file.type)) {
    return NextResponse.json(
      { error: "Invalid avatar file type. Allowed types: PNG, JPEG, WEBP, GIF." },
      { status: 400 }
    );
  }

  try {
    const uploadResult = await uploadFile(file, user.id, kind);
    if (uploadResult.kind !== "avatar") {
      throw new Error("Unexpected upload result kind for avatar");
    }
    return NextResponse.json({
      message: "File uploaded successfully",
      storageKey: uploadResult.storageKey,
      sizeBytes: uploadResult.sizeBytes,
    });
  } catch (error) {
    logger.error("Error uploading file:", error);
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
  }
}
