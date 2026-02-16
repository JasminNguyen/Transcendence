import { buildCondition } from "./builderHelper"

/* goal : build list of fields
 * receive a string with all the fields
 * like that : id,name,servings
 * return fields to be returned 
 */
export function buildSelect(fieldsParam: string | null) 
{                                                                    
  if (!fieldsParam)
	  return undefined;

  const fields = fieldsParam.split(",");

  return Object.fromEntries(fields.map(f => [f, true]));
}

/* goal : build lists of where 
 * receive the complete querry 
 * !if isNan(num) is used to atribute a number if we can, otherwise a string
 * return an object indicating sql condition
 */
export function buildWhere(searchParams: URLSearchParams)
{
  const where: Record<string, any> = {};

  searchParams.forEach((value, key) => {
    if (key.startsWith("where_")) {

      const [ ,field, operator] = key.split("_");
      const num = Number(value);
      const val = isNaN(num) ? value : num;
      
      Object.assign(where, buildCondition(field, val, operator));
    }
  });

  if (Object.keys(where).length > 0)
  {
    return where;
  } else
  {
    return undefined;
  }
}
