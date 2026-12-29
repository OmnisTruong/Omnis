import { NextResponse } from "next/server";

import { financeSummaryQuerySchema } from "@omnis/api-contracts/finance";

import { buildFinanceSummary } from "../../../../../lib/finance/summary";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

/** Returns the authenticated owner's monthly Finance summary. */
export async function GET(request: Request) {
    const parsed = financeSummaryQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid Finance summary query." } }, { status: 422 });
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
    const [accountsResult, transactionsResult] = await Promise.all([
        supabase.from("finance_accounts").select("id,currency,opening_balance").eq("owner_id", data.user.id),
        supabase.from("finance_transactions").select("account_id,transfer_account_id,type,amount,currency,occurred_on,deleted_at").eq("owner_id", data.user.id).is("deleted_at", null)
    ]);
    return NextResponse.json({ data: buildFinanceSummary(accountsResult.data ?? [], transactionsResult.data ?? [], parsed.data.month, parsed.data.currency) });
}

