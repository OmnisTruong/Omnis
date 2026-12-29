import fs from "node:fs";

function readEnv() {
    const source = fs.readFileSync("apps/web/.env.local", "utf8");
    return Object.fromEntries(
        source
            .split(/\r?\n/)
            .filter((line) => line && !line.startsWith("#"))
            .map((line) => {
                const index = line.indexOf("=");
                return [line.slice(0, index), line.slice(index + 1).replace(/^['"]|['"]$/g, "")];
            })
    );
}

async function createSyntheticUser(supabaseUrl, adminKey, email, password, displayName) {
    const response = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
        body: JSON.stringify({ email, email_confirm: true, password, user_metadata: { display_name: displayName } }),
        headers: { apikey: adminKey, Authorization: `Bearer ${adminKey}`, "Content-Type": "application/json" },
        method: "POST"
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body?.id) throw new Error(`CREATE_USER_FAILED_${response.status}`);
    return body.id;
}



async function signIn(baseUrl, email, password) {
    const response = await fetch(`${baseUrl}/api/auth/sign-in`, {
        body: JSON.stringify({ email, password }),
        headers: { "Content-Type": "application/json" },
        method: "POST"
    });
    const cookies = response.headers.getSetCookie?.() ?? [];
    if (!response.ok || cookies.length === 0) throw new Error(`SIGN_IN_FAILED_${response.status}`);
    return cookies.map((cookie) => cookie.split(";", 1)[0]).join("; ");
}

async function api(baseUrl, path, cookie, init = {}) {
    const response = await fetch(`${baseUrl}${path}`, {
        ...init,
        headers: { ...(init.headers ?? {}), Cookie: cookie }
    });
    const body = await response.json().catch(() => null);
    return { body, response };
}

const env = readEnv();
const baseUrl = env.T22_APP_BASE_URL ?? "http://localhost:3000";
const supabaseUrl = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
const adminKey = env.SUPABASE_SECRET_KEY;
if (!supabaseUrl || !adminKey) throw new Error("SUPABASE_ADMIN_CONFIG_MISSING");
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const users = [
    { email: `omnis-t22-a-${suffix}@example.com`, password: `T22-A-${suffix}-Safe!` },
    { email: `omnis-t22-b-${suffix}@example.com`, password: `T22-B-${suffix}-Safe!` }
];

for (const [index, user] of users.entries()) {
    await createSyntheticUser(supabaseUrl, adminKey, user.email, user.password, `Omnis T22 Synthetic ${index + 1}`);
}

const aCookie = await signIn(baseUrl, users[0].email, users[0].password);
const bCookie = await signIn(baseUrl, users[1].email, users[1].password);
const capture = await api(baseUrl, "/api/v1/capture", aCookie, {
    body: JSON.stringify({ idempotencyKey: `t22-${suffix}`, title: `T22 synthetic isolation ${suffix}`, type: "task" }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
});
if (!capture.response.ok || !capture.body?.data?.id) throw new Error(`CAPTURE_FAILED_${capture.response.status}`);

const taskId = capture.body.data.id;
const ownerRead = await api(baseUrl, `/api/v1/tasks/${taskId}`, aCookie);
const crossOwnerRead = await api(baseUrl, `/api/v1/tasks/${taskId}`, bCookie);
const inbox = await api(baseUrl, "/api/v1/inbox?page=1&pageSize=50", aCookie);
const complete = await api(baseUrl, `/api/v1/tasks/${taskId}`, aCookie, {
    body: JSON.stringify({ status: "done" }),
    headers: { "Content-Type": "application/json" },
    method: "PATCH"
});
const dailyReview = await api(baseUrl, "/api/v1/reviews/daily", aCookie);
const weeklyReview = await api(baseUrl, "/api/v1/reviews/weekly", aCookie);

const ownerReadPass = ownerRead.response.ok && ownerRead.body?.data?.id === taskId;
const crossOwnerPass = crossOwnerRead.response.status === 404 || crossOwnerRead.response.status === 401;
const inboxPass = inbox.response.ok && Array.isArray(inbox.body?.data) && inbox.body.data.some((item) => item.id === taskId);
const completePass = complete.response.ok;
const reviewPass = dailyReview.response.ok && weeklyReview.response.ok;

console.log(JSON.stringify({
    accounts: users.map((user) => ({ email: user.email })),
    taskId,
    checks: { ownerReadPass, crossOwnerPass, inboxPass, completePass, reviewPass },
    statuses: {
        ownerRead: ownerRead.response.status,
        crossOwnerRead: crossOwnerRead.response.status,
        inbox: inbox.response.status,
        complete: complete.response.status,
        dailyReview: dailyReview.response.status,
        weeklyReview: weeklyReview.response.status
    }
}, null, 2));

await api(baseUrl, `/api/v1/tasks/${taskId}`, aCookie, { method: "DELETE" });

if (!ownerReadPass || !crossOwnerPass || !inboxPass || !completePass || !reviewPass) process.exitCode = 1;
