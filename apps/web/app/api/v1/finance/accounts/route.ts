import { NextResponse } from "next/server";

import { financeAccountCreateSchema } from "@omnis/api-contracts/finance";

import { insertFinanceAccount, listFinanceAccounts } from "../../../../../lib/finance/repository";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

async function owner() {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
}

export async function GET() {
    try {
        const ownerId = await owner();
        if (!ownerId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
        return NextResponse.json({ data: await listFinanceAccounts(ownerId) });
    } catch {
        return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not load Finance accounts." } }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const parsed = financeAccountCreateSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid Finance account." } }, { status: 422 });
    try {
        const ownerId = await owner();
        if (!ownerId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
        return NextResponse.json({ data: await insertFinanceAccount(ownerId, parsed.data) }, { status: 201 });
    } catch {
        return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not create Finance account." } }, { status: 500 });
    }
}
