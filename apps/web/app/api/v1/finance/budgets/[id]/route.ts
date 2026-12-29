import { NextResponse } from "next/server";
import { financeBudgetUpdateSchema } from "@omnis/api-contracts/finance";
import { createSupabaseServerClient } from "../../../../../../lib/supabase/server";

/** Updates one owner-scoped monthly budget. */
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const parsed = financeBudgetUpdateSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid Finance budget." } }, { status: 422 });
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
    const input = parsed.data;
    const update = { ...(input.categoryId === undefined ? {} : { category_id: input.categoryId }), ...(input.month === undefined ? {} : { month: input.month }), ...(input.amount === undefined ? {} : { amount: input.amount }), ...(input.currency === undefined ? {} : { currency: input.currency }) };
    const result = await supabase.from("finance_budgets").update(update).eq("id", (await context.params).id).eq("owner_id", data.user.id).select("*").single();
    if (result.error) return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not update Finance budget." } }, { status: 500 });
    return NextResponse.json({ data: result.data });
}
