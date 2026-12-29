import type {
    FinanceAccountCreateInput,
    FinanceAccountUpdateInput,
    FinanceCategoryCreateInput,
    FinanceCategoryUpdateInput,
    FinanceTransactionCreateInput,
    FinanceTransactionListQuery,
    FinanceTransactionUpdateInput
} from "@omnis/api-contracts/finance";

import { createSupabaseServerClient } from "../supabase/server";

/** Lists owner-scoped Finance accounts. */
export async function listFinanceAccounts(ownerId: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("finance_accounts").select("*").eq("owner_id", ownerId).order("created_at");
    if (error) throw new Error("FINANCE_ACCOUNT_LIST_FAILED");
    return data ?? [];
}

/** Creates an owner-scoped Finance account. */
export async function insertFinanceAccount(ownerId: string, input: FinanceAccountCreateInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("finance_accounts").insert({ owner_id: ownerId, name: input.name, kind: input.kind, currency: input.currency, opening_balance: input.openingBalance }).select("*").single();
    if (error) throw new Error(error.code === "23505" ? "FINANCE_CONFLICT" : "FINANCE_ACCOUNT_CREATE_FAILED");
    return data;
}

/** Updates an owner-scoped Finance account. */
export async function updateFinanceAccount(ownerId: string, id: string, input: FinanceAccountUpdateInput) {
    const supabase = await createSupabaseServerClient();
    const update = { ...(input.name === undefined ? {} : { name: input.name }), ...(input.kind === undefined ? {} : { kind: input.kind }), ...(input.currency === undefined ? {} : { currency: input.currency }), ...(input.openingBalance === undefined ? {} : { opening_balance: input.openingBalance }), ...(input.isArchived === undefined ? {} : { is_archived: input.isArchived }) };
    const { data, error } = await supabase.from("finance_accounts").update(update).eq("id", id).eq("owner_id", ownerId).select("*").single();
    if (error) throw new Error(error.code === "PGRST116" ? "FINANCE_NOT_FOUND" : "FINANCE_ACCOUNT_UPDATE_FAILED");
    return data;
}

/** Lists owner-scoped Finance categories. */
export async function listFinanceCategories(ownerId: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("finance_categories").select("*").eq("owner_id", ownerId).order("name");
    if (error) throw new Error("FINANCE_CATEGORY_LIST_FAILED");
    return data ?? [];
}

/** Creates an owner-scoped Finance category. */
export async function insertFinanceCategory(ownerId: string, input: FinanceCategoryCreateInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("finance_categories").insert({ owner_id: ownerId, name: input.name, kind: input.kind }).select("*").single();
    if (error) throw new Error(error.code === "23505" ? "FINANCE_CONFLICT" : "FINANCE_CATEGORY_CREATE_FAILED");
    return data;
}

/** Updates an owner-scoped Finance category. */
export async function updateFinanceCategory(ownerId: string, id: string, input: FinanceCategoryUpdateInput) {
    const supabase = await createSupabaseServerClient();
    const update = { ...(input.name === undefined ? {} : { name: input.name }), ...(input.kind === undefined ? {} : { kind: input.kind }), ...(input.isArchived === undefined ? {} : { is_archived: input.isArchived }) };
    const { data, error } = await supabase.from("finance_categories").update(update).eq("id", id).eq("owner_id", ownerId).select("*").single();
    if (error) throw new Error(error.code === "PGRST116" ? "FINANCE_NOT_FOUND" : "FINANCE_CATEGORY_UPDATE_FAILED");
    return data;
}

/** Lists bounded owner-scoped Finance transactions. */
export async function listFinanceTransactions(ownerId: string, query: FinanceTransactionListQuery) {
    const supabase = await createSupabaseServerClient();
    let request = supabase.from("finance_transactions").select("*").eq("owner_id", ownerId).is("deleted_at", null).order("occurred_on", { ascending: false }).range((query.page - 1) * query.pageSize, query.page * query.pageSize - 1);
    if (query.from) request = request.gte("occurred_on", query.from);
    if (query.to) request = request.lte("occurred_on", query.to);
    if (query.accountId) request = request.or(`account_id.eq.${query.accountId},transfer_account_id.eq.${query.accountId}`);
    const { data, error, count } = await request;
    if (error) throw new Error("FINANCE_TRANSACTION_LIST_FAILED");
    return { data: data ?? [], totalItems: count ?? 0 };
}

/** Creates an owner-scoped Finance transaction after validating account references. */
export async function insertFinanceTransaction(ownerId: string, input: FinanceTransactionCreateInput) {
    const supabase = await createSupabaseServerClient();
    const ids = [input.accountId, input.transferAccountId].filter(Boolean);
    const { data: accounts, error: accountError } = await supabase.from("finance_accounts").select("id,currency,is_archived").eq("owner_id", ownerId).in("id", ids);
    if (accountError || !accounts || accounts.length !== ids.length || accounts.some((account) => account.is_archived)) throw new Error("OWNERSHIP_REFERENCE_INVALID");
    if (input.type === "transfer" && (input.accountId === input.transferAccountId || accounts.some((account) => account.currency.trim() !== input.currency))) throw new Error("FINANCE_TRANSFER_INVALID");
    const { data, error } = await supabase.from("finance_transactions").insert({ owner_id: ownerId, account_id: input.accountId, transfer_account_id: input.transferAccountId, type: input.type, amount: input.amount, currency: input.currency, category_id: input.categoryId, occurred_on: input.occurredOn, description: input.description }).select("*").single();
    if (error) throw new Error("FINANCE_TRANSACTION_CREATE_FAILED");
    return data;
}

/** Updates an owner-scoped Finance transaction. */
export async function updateFinanceTransaction(ownerId: string, id: string, input: FinanceTransactionUpdateInput) {
    const supabase = await createSupabaseServerClient();
    const update = { ...(input.accountId === undefined ? {} : { account_id: input.accountId }), ...(input.transferAccountId === undefined ? {} : { transfer_account_id: input.transferAccountId }), ...(input.type === undefined ? {} : { type: input.type }), ...(input.amount === undefined ? {} : { amount: input.amount }), ...(input.currency === undefined ? {} : { currency: input.currency }), ...(input.categoryId === undefined ? {} : { category_id: input.categoryId }), ...(input.occurredOn === undefined ? {} : { occurred_on: input.occurredOn }), ...(input.description === undefined ? {} : { description: input.description }) };
    const { data, error } = await supabase.from("finance_transactions").update(update).eq("owner_id", ownerId).eq("id", id).is("deleted_at", null).select("*").single();
    if (error) throw new Error(error.code === "PGRST116" ? "FINANCE_NOT_FOUND" : "FINANCE_TRANSACTION_UPDATE_FAILED");
    return data;
}

/** Soft-deletes an owner-scoped Finance transaction. */
export async function softDeleteFinanceTransaction(ownerId: string, id: string) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("finance_transactions").update({ deleted_at: new Date().toISOString() }).eq("owner_id", ownerId).eq("id", id).is("deleted_at", null);
    if (error) throw new Error("FINANCE_TRANSACTION_DELETE_FAILED");
}
