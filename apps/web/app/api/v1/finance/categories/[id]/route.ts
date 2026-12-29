import { NextResponse } from "next/server";
import { financeCategoryUpdateSchema } from "@omnis/api-contracts/finance";
import { updateFinanceCategory } from "../../../../../../lib/finance/repository";
import { createSupabaseServerClient } from "../../../../../../lib/supabase/server";

/** Updates one owner-scoped Finance category. */
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const parsed = financeCategoryUpdateSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid Finance category." } }, { status: 422 });
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
    try { return NextResponse.json({ data: await updateFinanceCategory(data.user.id, (await context.params).id, parsed.data) }); } catch { return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not update Finance category." } }, { status: 500 }); }
}
