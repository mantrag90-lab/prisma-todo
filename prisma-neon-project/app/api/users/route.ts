
import prisma from "@/lib/prisma";
import { NextRequest } from "next/server";

// GET: Fetch all users
export async function GET() {
  try {
    const users = await prisma.user.findMany();

    return Response.json({
      success: true,
      users,
    });
  } catch (error) {
    console.error(error);

    return Response.json(
      { success: false, message: "Failed to fetch users" },
      { status: 500 }
    );
  }
}

// POST: Create a new user
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { name, email } = body as { name?: unknown; email?: unknown };

    // Basic validation
    if (!email || typeof email !== "string") {
      return Response.json(
        { success: false, message: "Valid email is required" },
        { status: 400 }
      );
    }

    if (name !== undefined && name !== null && typeof name !== "string") {
      return Response.json(
        { success: false, message: "Name must be a string" },
        { status: 400 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name: name ?? null,
        email,
      },
    });

    return Response.json(
      {
        success: true,
        message: "User created successfully",
        user,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);

    return Response.json(
      { success: false, message: "Failed to create user. Email may already exist." },
      { status: 500 }
    );
  }
}
