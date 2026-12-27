import { NextResponse } from "next/server";

import { taskListQuerySchema } from "@omnis/api-contracts/task";

import { listTasks } from "../../../../lib/tasks/repository";

export async function GET(request: Request) {
    const query = taskListQuerySchema.safeParse({
        ...Object.fromEntries(new URL(request.url).searchParams),
        status: "inbox"
    });

    if (!query.success) {
        return NextResponse.json(
            { error: { code: "VALIDATION_ERROR", message: "Invalid Inbox filters.", details: query.error.flatten() } },
            { status: 422 }
        );
    }

    try {
        const result = await listTasks(query.data);
        return NextResponse.json({
            data: result.data,
            pagination: {
                page: query.data.page,
                pageSize: query.data.pageSize,
                totalItems: result.totalItems,
                totalPages: Math.ceil(result.totalItems / query.data.pageSize)
            }
        });
    } catch (error) {
        const unauthenticated = error instanceof Error && error.message === "UNAUTHENTICATED";
        return NextResponse.json(
            {
                error: {
                    code: unauthenticated ? "UNAUTHENTICATED" : "INTERNAL_ERROR",
                    message: unauthenticated ? "Authentication is required." : "Could not load Inbox."
                }
            },
            { status: unauthenticated ? 401 : 500 }
        );
    }
}
