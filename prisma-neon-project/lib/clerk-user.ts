import { auth, clerkClient } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function getSignedInDatabaseUser() {
  const { userId } = await auth();
  if (!userId) return null;

  const client = await clerkClient();
  const clerkUser = await client.users.getUser(userId);
  const email =
    clerkUser.emailAddresses.find(
      (address) => address.id === clerkUser.primaryEmailAddressId
    )?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress;

  if (!email) return null;

  const fullName =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
    clerkUser.username ||
    null;

  let user;
  try {
    user = await prisma.user.upsert({
      where: { email },
      create: {
        email,
        name: fullName,
      },
      update: fullName ? { name: fullName } : {},
    });
  } catch (err) {
    // Handle concurrent first-load upsert race condition (P2002)
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      user = await prisma.user.findUnique({ where: { email } });
      if (!user) throw err;
    } else {
      throw err;
    }
  }

  if (
    user.isSubscribed &&
    user.subscriptionEnds &&
    user.subscriptionEnds < new Date()
  ) {
    return prisma.user.update({
      where: { id: user.id },
      data: { isSubscribed: false, subscriptionEnds: null },
    });
  }

  return user;
}

export async function isCurrentUserAdmin() {
  const { userId } = await auth();
  if (!userId) return false;

  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  return user.publicMetadata.role === "admin";
}
