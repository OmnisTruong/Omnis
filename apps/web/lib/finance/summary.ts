import { addDecimal, subtractDecimal } from "./domain";

/** Builds a single-currency monthly Finance projection from owner-scoped rows. */
export function buildFinanceSummary(accounts: Array<{ id: string; currency: string; opening_balance: string }>, transactions: Array<{ account_id: string; transfer_account_id?: string | null; type: string; amount: string; currency: string; occurred_on: string; deleted_at?: string | null }>, month: string, currency: string) {
    const monthTransactions = transactions.filter((item) => item.currency.trim() === currency && item.occurred_on.startsWith(month) && !item.deleted_at);
    const balanceTransactions = transactions.filter((item) => item.currency.trim() === currency && item.occurred_on <= `${month}-31` && !item.deleted_at);
    let income = "0.00";
    let expense = "0.00";
    const balances = accounts.filter((account) => account.currency.trim() === currency).map((account) => ({ accountId: account.id, balance: account.opening_balance }));
    for (const transaction of monthTransactions) {
        if (transaction.type === "income") income = addDecimal(income, transaction.amount);
        if (transaction.type === "expense") expense = addDecimal(expense, transaction.amount);
    }
    for (const transaction of balanceTransactions) {
        if (transaction.type === "income") {
            const account = balances.find((item) => item.accountId === transaction.account_id);
            if (account) account.balance = addDecimal(account.balance, transaction.amount);
        }
        if (transaction.type === "expense") {
            const account = balances.find((item) => item.accountId === transaction.account_id);
            if (account) account.balance = subtractDecimal(account.balance, transaction.amount);
        }
        if (transaction.type === "transfer") {
            const source = balances.find((item) => item.accountId === transaction.account_id);
            const destination = balances.find((item) => item.accountId === transaction.transfer_account_id);
            if (source) source.balance = subtractDecimal(source.balance, transaction.amount);
            if (destination) destination.balance = addDecimal(destination.balance, transaction.amount);
        }
    }
    return { month, currency, income, expense, net: subtractDecimal(income, expense), accounts: balances };
}
