/**
 * Shared client-side filter types for users API helpers and hooks.
 */

/**
 * Customized where-filter type for field selection and filtering.
 * Instead of using the Prisma.UserWhereInput directly, it serves to 
 * (1) reduce complexity of client API options (Prisma.UserWhereInput allows a huge query language) and
 * (2) avoid exposing Prisma types to the client API surface.
 * 
 * These are the only kinds of filters the client API supports
 */
export type FriendshipWhereCondition =
  | string
  | {
      equals?: string;
      contains?: string;
    };
