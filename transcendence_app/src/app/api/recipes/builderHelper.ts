
/* Goal : deal with conditions for the where ( greater than, less than ...)
 * receive the field the value and the operator
 * return an error if the operators is not one of the list
 * otherwise return the object with the appropriate value in it.
 * */
export function buildCondition(
  field: string,
  value: string | number,
  operator?: string
): Record<string, any>

{
  if (!operator) 
  {
    return { [field]: value };
  }

  const prismaOperators: Record<string, string> = {
    gt: "gt",
    gte: "gte",
    lt: "lt",
    lte: "lte",
    contains: "contains",
  };

  const prismaOp = prismaOperators[operator];

  if (!prismaOp)
  {
	throw new Error(`Unsupported operator: ${operator}`);
  }

  return { [field]: { [prismaOp]: value } };
}

