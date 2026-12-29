import { NextResponse } from "next/server";
import { financeCategoryCreateSchema } from "@omnis/api-contracts/finance";
import { insertFinanceCategory, listFinanceCategories } from "../../../../../lib/finance/repository";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

async function getOwner() { const supabase = await createSupabaseServerClient(); const { data } = await supabase.auth.getUser(); return data.user?.id ?? null; }
export async function GET() { try { const ownerId = await getOwner(); if (!ownerId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 }); return NextResponse.json({ data: await listFinanceCategories(ownerId) }); } catch { return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not load Finance categories." } }, { status: 500 }); } }
export async function POST(request: Request) { const parsed = financeCategoryCreateSchema.safeParse(await request.json()); if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid Finance category." } }, { status: 422 }); try { const ownerId = await getOwner(); if (!ownerId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 }); return NextResponse.json({ data: await insertFinanceCategory(ownerId, parsed.data) }, { status: 201 }); } catch { return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not create Finance category." } }, { status: 500 }); } }
