/**
 * Shared client-side filter types for users API helpers and hooks.
 */
export type UserWhereCondition =
  | string
  | {
      equals?: string;
      contains?: string;
    };
