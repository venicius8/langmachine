import fastify from "fastify";
import prisma from "./lib/prisma.js";
import indexRouter from "./routers/index.js";

const app = fastify({ logger: true });

app.register(indexRouter);

export default async function startServer(port = 3000, host = "127.0.0.1") {
  await app.listen({ port, host });

  // Stop accepting new connections and close the DB pool cleanly
  const shutdown = async () => {
    await new Promise<void>((resolve) => app.close(() => resolve()));
    await prisma.$disconnect();
  };

  process.once("SIGINT", () => void shutdown().finally(() => process.exit(0)));
  process.once("SIGTERM", () => void shutdown().finally(() => process.exit(0)));

  return { app, shutdown };
}
