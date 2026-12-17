import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSignedInDatabaseUser } from "@/lib/clerk-user";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSignedInDatabaseUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      completed?: unknown;
      title?: unknown;
    };
    const { id: todoId } = await params;

    const todo = await prisma.todo.findUnique({
      where: { id: todoId },
    });

    if (!todo) {
      return NextResponse.json({ error: "Todo not found" }, { status: 404 });
    }

    if (todo.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const data: { completed?: boolean; title?: string } = {};

    if (typeof body.completed === "boolean") {
      data.completed = body.completed;
    }

    if (body.title !== undefined) {
      const trimmedTitle =
        typeof body.title === "string" ? body.title.trim() : "";
      if (!trimmedTitle) {
        return NextResponse.json(
          { error: "Todo title cannot be empty." },
          { status: 400 }
        );
      }
      if (trimmedTitle.length > 200) {
        return NextResponse.json(
          { error: "Todo title must be 200 characters or fewer." },
          { status: 400 }
        );
      }
      data.title = trimmedTitle;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided to update." },
        { status: 400 }
      );
    }

    const updatedTodo = await prisma.todo.update({
      where: { id: todoId },
      data,
    });

    return NextResponse.json(updatedTodo);
  } catch (error) {
    console.error("Error updating todo:", error);
    return NextResponse.json(
      { error: "Failed to update todo." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSignedInDatabaseUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: todoId } = await params;

    const todo = await prisma.todo.findUnique({
      where: { id: todoId },
    });

    if (!todo) {
      return NextResponse.json({ error: "Todo not found" }, { status: 404 });
    }

    if (todo.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.todo.delete({
      where: { id: todoId },
    });

    return NextResponse.json({ message: "Todo deleted successfully" });
  } catch (error) {
    console.error("Error deleting todo:", error);
    return NextResponse.json(
      { error: "Failed to delete todo." },
      { status: 500 }
    );
  }
}
