import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

/**
 * brief - helper function to create a new rawInput in the database with the given data
 * @param data the data for the new rawInput, should match the shape of the RawInput model in the Prisma schema
 * @returns the created rawInput object from the database
 * example usage:
 * const newRawInput = await createRawRecipe({
 *  sourceType: "Paste",
 *  rawText: "1 cup flour\n2 eggs\n1/2 cup milk",
 *  createdById: 1,
 * });
 * console.log(newRawInput);
 * // Output: {
 * //   id: "987654321",
 * //   sourceType: "Paste",
 * //   rawText: "1 cup flour\n2 eggs\n1/2 cup milk",
 * //   createdById: 1,
 * // }
 */
export async function createRawRecipe(data: Prisma.RawInputUncheckedCreateInput) {
  const newRawInput = await prisma.rawInput.create({
    data: {
      sourceType: data.sourceType,
      rawText: data.rawText,
      createdById: data.createdById,
    },
  });
  return newRawInput;
}
