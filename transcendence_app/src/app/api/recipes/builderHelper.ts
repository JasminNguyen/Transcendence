
/* Goal : deal with conditions ( greater than, less than ...)
 * receive the field the value and the operator
 * return an error if the operators is not one of the list
 * otherwise return the object with the appropriate value in it.
 * */

export function buildCondition(
  field: string,
  value: string | number,
  operator?: string,
  existingField?: Record<string, any> // optional: merge into this
): Record<string, any> {
  if (!operator) {
    return { [field]: value };
  }

  const prismaOperators: Record<string, string> = {
    gt: "gt",
    gte: "gte",
    lt: "lt",
    lte: "lte",
    contains: "contains",
    equals: "equals", // fixed typo "egals" → "equals"
  };

  const prismaOp = prismaOperators[operator];
  if (!prismaOp) {
    throw new Error(`Unsupported operator: ${operator}`);
  }

  // merge with existing field operators if present
  const fieldValue = existingField?.[field] ?? {};
  return { [field]: { ...fieldValue, [prismaOp]: value } };
}

