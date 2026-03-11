import { PrismaFieldCondition } from "./types";

/* Goal : deal with conditions ( greater than, less than ...)
 * receive the field the value and the operator
 * otherwise return the object with the appropriate value in it.
 * */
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

