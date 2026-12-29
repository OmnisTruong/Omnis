export type FinanceExportRow = Record<string, string | null | undefined>;
function csv(value: string | null | undefined) { const text = value ?? ""; return `"${text.replaceAll('"', '""')}"`; }
/** Serializes Finance rows without numeric conversion or formula execution. */
export function serializeFinanceCsv(rows: FinanceExportRow[]): string { const columns = ["id", "type", "amount", "currency", "account_id", "transfer_account_id", "category_id", "occurred_on", "description", "created_at"]; return `﻿${columns.join(",")}\n${rows.map((row) => columns.map((column) => csv(row[column])).join(",")).join("\n")}\n`; }
