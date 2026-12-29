import { z } from "zod";

import { dateOnlySchema, paginationRequestSchema } from "./index";

export const financeAccountKindSchema = z.enum(["cash", "bank", "e_wallet"]);
export const financeTransactionTypeSchema = z.enum(["income", "expense", "transfer"]);
export const financeCategoryKindSchema = z.enum(["income", "expense"]);
export const financeCurrencySchema = z.string().trim().regex(/^[A-Za-z]{3}$/).transform((value) => value.toUpperCase());
export const financeAmountSchema = z.string().trim().regex(/^\d+(\.\d{1,4})?$/);

export const financeAccountCreateSchema = z.object({
    name: z.string().trim().min(1).max(120),
    kind: financeAccountKindSchema,
    currency: financeCurrencySchema,
    openingBalance: financeAmountSchema.default("0")
}).strict();
export const financeAccountUpdateSchema = financeAccountCreateSchema.partial().extend({ isArchived: z.boolean().optional() }).strict();
export const financeCategoryCreateSchema = z.object({ name: z.string().trim().min(1).max(120), kind: financeCategoryKindSchema }).strict();
export const financeCategoryUpdateSchema = financeCategoryCreateSchema.partial().extend({ isArchived: z.boolean().optional() }).strict();
export const financeTransactionCreateSchema = z.object({
    accountId: z.string().uuid(),
    transferAccountId: z.string().uuid().optional(),
    type: financeTransactionTypeSchema,
    amount: financeAmountSchema,
    currency: financeCurrencySchema,
    categoryId: z.string().uuid().optional(),
    occurredOn: dateOnlySchema,
    description: z.string().max(500).optional()
}).strict();
export const financeTransactionUpdateSchema = financeTransactionCreateSchema.partial().strict();
export const financeSummaryQuerySchema = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/), currency: financeCurrencySchema });
export const financeTransactionListQuerySchema = paginationRequestSchema.extend({
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
    accountId: z.string().uuid().optional()
});
export const financeBudgetCreateSchema = z.object({
    categoryId: z.string().uuid(),
    month: dateOnlySchema,
    amount: financeAmountSchema,
    currency: financeCurrencySchema
}).strict();
export const financeBudgetUpdateSchema = financeBudgetCreateSchema.partial().strict();

export type FinanceAccountKind = z.infer<typeof financeAccountKindSchema>;
export type FinanceTransactionType = z.infer<typeof financeTransactionTypeSchema>;
export type FinanceCurrency = z.infer<typeof financeCurrencySchema>;
export type FinanceTransactionInput = Pick<z.infer<typeof financeTransactionCreateSchema>, "amount" | "type">;
export type FinanceAccountCreateInput = z.infer<typeof financeAccountCreateSchema>;
export type FinanceAccountUpdateInput = z.infer<typeof financeAccountUpdateSchema>;
export type FinanceCategoryCreateInput = z.infer<typeof financeCategoryCreateSchema>;
export type FinanceCategoryUpdateInput = z.infer<typeof financeCategoryUpdateSchema>;
export type FinanceTransactionCreateInput = z.infer<typeof financeTransactionCreateSchema>;
export type FinanceTransactionUpdateInput = z.infer<typeof financeTransactionUpdateSchema>;
export type FinanceTransactionListQuery = z.infer<typeof financeTransactionListQuerySchema>;
export type FinanceSummaryQuery = z.infer<typeof financeSummaryQuerySchema>;
export type FinanceBudgetCreateInput = z.infer<typeof financeBudgetCreateSchema>;
export type FinanceBudgetUpdateInput = z.infer<typeof financeBudgetUpdateSchema>;
