import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSignedInDatabaseUser } from "@/lib/clerk-user";

const ITEMS_PER_PAGE = 8;

export async function GET(req: NextRequest) {
  try {
    const user = await getSignedInDatabaseUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const page =
      Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const search = (searchParams.get("search") || "").trim();
    const status = searchParams.get("status") || "all";

    const completedFilter =
      status === "completed" ? true : status === "active" ? false : undefined;

    const whereClause = {
      userId: user.id,
      ...(search
        ? {
            title: {
              contains: search,
              mode: "insensitive" as const,
            },
          }
        : {}),
      ...(completedFilter !== undefined ? { completed: completedFilter } : {}),
    };

    const [filteredCount, totalCount, completedCount] = await Promise.all([
      prisma.todo.count({ where: whereClause }),
      prisma.todo.count({ where: { userId: user.id } }),
      prisma.todo.count({ where: { userId: user.id, completed: true } }),
    ]);

    const totalPages = Math.max(1, Math.ceil(filteredCount / ITEMS_PER_PAGE));
    const safePage = Math.min(page, totalPages);

    const todos = await prisma.todo.findMany({
      where: whereClause,
      orderBy: [{ completed: "asc" }, { createdAt: "desc" }],
      take: ITEMS_PER_PAGE,
      skip: (safePage - 1) * ITEMS_PER_PAGE,
    });

    return NextResponse.json({
      todos,
      currentPage: safePage,
      totalPages,
      filteredCount,
      totalCount,
      completedCount,
      activeCount: totalCount - completedCount,
    });
  } catch (error) {
    console.error("Error fetching todos:", error);
    const detail =
      process.env.NODE_ENV !== "production" && error instanceof Error
        ? ` (${error.message})`
        : "";
    return NextResponse.json(
      { error: `Failed to load todos. Please try again.${detail}` },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSignedInDatabaseUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const todoCount = await prisma.todo.count({ where: { userId: user.id } });

    if (!user.isSubscribed && todoCount >= 3) {
      return NextResponse.json(
        {
          error:
            "Free plan is limited to 3 todos. Subscribe to Pro to add unlimited todos.",
        },
        { status: 403 }
      );
    }

    const body = (await req.json()) as { title?: unknown };
    const title = typeof body.title === "string" ? body.title.trim() : "";

    if (!title) {
      return NextResponse.json(
        { error: "Please enter a todo title." },
        { status: 400 }
      );
    }

    if (title.length > 200) {
      return NextResponse.json(
        { error: "Todo title must be 200 characters or fewer." },
        { status: 400 }
      );
    }

    const todo = await prisma.todo.create({
      data: { title, userId: user.id },
    });

    return NextResponse.json(todo, { status: 201 });
  } catch (error) {
    console.error("Error creating todo:", error);
    const detail =
      process.env.NODE_ENV !== "production" && error instanceof Error
        ? ` (${error.message})`
        : "";
    return NextResponse.json(
      { error: `Failed to save todo to the database.${detail}` },
      { status: 500 }
    );
  }
}
