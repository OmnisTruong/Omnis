import { NextResponse } from "next/server";
import { financeBudgetCreateSchema } from "@omnis/api-contracts/finance";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

/** Lists or creates owner-scoped monthly budgets. */
export async function GET() {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
    const result = await supabase.from("finance_budgets").select("*").eq("owner_id", data.user.id).order("month", { ascending: false });
    return NextResponse.json({ data: result.data ?? [] });
}
export async function POST(request: Request) {
    const parsed = financeBudgetCreateSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid Finance budget." } }, { status: 422 });
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
    const result = await supabase.from("finance_budgets").insert({ owner_id: data.user.id, category_id: parsed.data.categoryId, month: parsed.data.month, amount: parsed.data.amount, currency: parsed.data.currency }).select("*").single();
    if (result.error) return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not create Finance budget." } }, { status: 500 });
    return NextResponse.json({ data: result.data }, { status: 201 });
}
