import type { FinanceTransactionInput } from "@omnis/api-contracts/finance";

function scale(value: string): bigint {
    const [whole, fraction = ""] = value.split(".");
    return BigInt(whole) * 10000n + BigInt(fraction.padEnd(4, "0"));
}

function format(value: bigint): string {
    const sign = value < 0n ? "-" : "";
    const absolute = value < 0n ? -value : value;
    const whole = absolute / 10000n;
    const fraction = (absolute % 10000n).toString().padStart(4, "0").replace(/0+$/, "").padEnd(2, "0");
    return `${sign}${whole}.${fraction}`;
}

/** Adds exact decimal strings using fixed four-place integer scaling. */
export function addDecimal(left: string, right: string): string {
    return format(scale(left) + scale(right));
}

/** Subtracts exact decimal strings using fixed four-place integer scaling. */
export function subtractDecimal(left: string, right: string): string {
    return format(scale(left) - scale(right));
}

/** Normalizes an ISO 4217 currency code. */
export function normalizeCurrency(value: string): string {
    return value.trim().toUpperCase();
}

/** Classifies the balance and summary effects of a manual transaction. */
export function classifyTransactionEffect(input: FinanceTransactionInput) {
    if (scale(input.amount) <= 0n) throw new Error("AMOUNT_MUST_BE_POSITIVE");

    if (input.type === "income") {
        return { income: format(scale(input.amount)), expense: "0.00", sourceDelta: format(scale(input.amount)), destinationDelta: "0.00" };
    }
    if (input.type === "expense") {
        return { income: "0.00", expense: format(scale(input.amount)), sourceDelta: format(-scale(input.amount)), destinationDelta: "0.00" };
    }
    return { income: "0.00", expense: "0.00", sourceDelta: format(-scale(input.amount)), destinationDelta: format(scale(input.amount)) };
}
