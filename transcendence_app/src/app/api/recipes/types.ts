export type PrismaFieldCondition = Record<string, string | number>;

export type SomeCondition = { some: Record<string, string | number> };

export type WhereClause = Record<string, PrismaFieldCondition | SomeCondition>;

export type SelectClause = Record<string, boolean>;
