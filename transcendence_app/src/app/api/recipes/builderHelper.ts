import { PrismaFieldCondition } from "./types";

/**
 * Builds a Prisma condition object for a single field.
 * @param field Field name targeted by the condition.
 * @param value Condition value.
 * @param operator Optional operator mapped to Prisma operators.
 * @param existingField Optional existing condition map for field merging.
 * @returns A field-to-condition object compatible with Prisma where clauses.
 */
export function buildCondition(
  field: string,
  value: string | number,
  operator?: string,
  existingField?: Record<string, PrismaFieldCondition>
): Record<string, PrismaFieldCondition> {
  const prismaOperators: Record<string, string> = {
    gt: "gt",
    gte: "gte",
    lt: "lt",
    lte: "lte",
    contains: "contains",
    equals: "equals",
    mode: "mode",
  };
  const prismaOp = operator ? prismaOperators[operator] : "equals";
  const fieldValue = existingField?.[field] ?? {};
  return { [field]: { ...fieldValue, [prismaOp]: value } };
}
