import dns from "node:dns";
import net from "node:net";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";

const fallbackResolver = new dns.Resolver();
fallbackResolver.setServers(["8.8.8.8", "1.1.1.1"]);

const lookupWithFallback: net.LookupFunction = (
  hostname,
  options,
  callback
) => {
  dns.lookup(hostname, options, (osErr, address, family) => {
    if (!osErr) {
      if (Array.isArray(address)) {
        (
          callback as (
            err: NodeJS.ErrnoException | null,
            addresses: dns.LookupAddress[]
          ) => void
        )(null, address);
      } else {
        callback(null, address, family);
      }
      return;
    }

    fallbackResolver.resolve4(hostname, (fallbackErr, addresses) => {
      if (fallbackErr || !addresses || addresses.length === 0) {
        callback(osErr, "", 4);
        return;
      }

      if (typeof options === "object" && options.all) {
        (
          callback as (
            err: NodeJS.ErrnoException | null,
            addresses: dns.LookupAddress[]
          ) => void
        )(
          null,
          addresses.map((ip) => ({ address: ip, family: 4 }))
        );
      } else {
        callback(null, addresses[0], 4);
      }
    });
  });
};

function createSocketWithDnsFallback() {
  const socket = new net.Socket();
  const originalConnect = socket.connect.bind(socket);

  socket.connect = ((
    portOrOptions: number | net.SocketConnectOpts,
    host?: string,
    connectionListener?: () => void
  ) => {
    if (typeof portOrOptions === "number") {
      if (typeof host === "string") {
        return originalConnect(
          {
            port: portOrOptions,
            host,
            lookup: lookupWithFallback,
          },
          connectionListener
        );
      }
      return originalConnect({ port: portOrOptions }, connectionListener);
    }
    return originalConnect(
      {
        ...portOrOptions,
        lookup: lookupWithFallback,
      },
      connectionListener
    );
  }) as typeof socket.connect;

  return socket;
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaWithDnsFallback?: PrismaClient;
};

function createPrismaClient() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL!,
    stream: createSocketWithDnsFallback,
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 30000,
  });

  pool.on("error", (err) => {
    console.error("PostgreSQL pool error:", err);
  });

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

// Replace any pre-HMR cached client that lacked DNS fallback
if (globalForPrisma.prisma && !globalForPrisma.prismaWithDnsFallback) {
  void globalForPrisma.prisma.$disconnect().catch(() => {});
  globalForPrisma.prisma = undefined;
}

const prisma = globalForPrisma.prismaWithDnsFallback ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaWithDnsFallback = prisma;
}

export default prisma;
