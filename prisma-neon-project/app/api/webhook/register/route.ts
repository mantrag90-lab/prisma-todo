import { verifyWebhook } from "@clerk/nextjs/webhooks";
import prisma from "@/lib/prisma";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  let event;

  try {
    event = await verifyWebhook(request, {
      signingSecret:
        process.env.CLERK_WEBHOOK_SIGNING_SECRET || process.env.WEBOOK_SECRET,
    });
  } catch (error) {
    console.error("Error verifying Clerk webhook", error);
    return Response.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  if (event.type === "user.created") {
    const primaryEmail = event.data.email_addresses.find(
      (email) => email.id === event.data.primary_email_address_id,
    );

    if (!primaryEmail) {
      return Response.json({ error: "No primary email found" }, { status: 400 });
    }

    try {
      await prisma.user.upsert({
        where: { email: primaryEmail.email_address },
        create: {
          email: primaryEmail.email_address,
          name: [event.data.first_name, event.data.last_name]
            .filter(Boolean)
            .join(" ") || null,
        },
        update: {},
      });
    } catch (error) {
      console.error("Error creating user in database", error);
      return Response.json({ error: "Error creating user in database" }, { status: 500 });
    }
  }

  return Response.json({ received: true });
}
