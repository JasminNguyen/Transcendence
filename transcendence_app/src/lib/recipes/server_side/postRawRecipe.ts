import { prisma } from "@/lib/prisma";
import type { Recipe, Prisma } from "@prisma/client";

/**
 * brief - helper function to create a new rawInput in the database with the given data
 * @param data the data for the new rawInput, should match the shape of the RawInput model in the Prisma schema
 * @returns the created rawInput object from the database
 * example usage:
 * const newRawInput = await createRawRecipe({
 *  sourceType: "Paste",
 *  rawText: "1 cup flour\n2 eggs\n1/2 cup milk",
 *  createdById: "123456789",
 * });
 * console.log(newRawInput);
 * // Output: {
 * //   id: "987654321",
 * //   sourceType: "Paste",
 * //   rawText: "1 cup flour\n2 eggs\n1/2 cup milk",
 * //   createdById: "123456789",
 * // }
 */
export async function createRawRecipe(data: Prisma.RawInputCreateInput) {
	const newRawInput = await prisma.rawInput.create({
		data: {
      sourceType: data.sourceType,
      rawText: data.rawText,
      createdById: data.createdById,
    }
	});
	return newRawInput;
}




/**
 * brief - helper function to validate the user's credentials and return the user object if valid, or an error response if not
 * @param username_email
 * @param password
 * @returns the user object if the credentials are valid, or a JSON response with an error message if not
 */
export default async function validateCredentials(username_email: string, password: string) {

    //find user in the database by username or email
    const user = await prisma.user.findFirst({
        //return the first user row matching the criteria, or null if no match is found
        where: {
          OR: [
            //at least one of these must match
            { username: username_email.trim() }, //match rows where username equals the provided username_email
            { email: username_email.toLowerCase().trim() }, //email gets normalized to lowercase before matching, since we also store it in lowercase in the db
          ],
        },
      });

      if (!user) {
        return NextResponse.json(
          { error: "Invalid username or password" },
          { status: 401 },
        );
      }
