import fastify from "fastify";
import prisma from "./lib/prisma.js";
import indexRouter from "./routers/index.js";

const app = fastify({ logger: true });

app.register(indexRouter);

export default async function startServer(port = 3000, host = "127.0.0.1") {
  await app.listen({ port, host });

  let shutdownPromise: Promise<void> | undefined;

  const shutdown = () => {
    if (!shutdownPromise) {
      process.off("SIGINT", onSigint);
      process.off("SIGTERM", onSigterm);

      shutdownPromise = (async () => {
        const errors: unknown[] = [];

        try {
          await app.close();
        } catch (error) {
          errors.push(error);
        }

        try {
          await prisma.$disconnect();
        } catch (error) {
          errors.push(error);
        }

        if (errors.length === 1) {
          throw errors[0];
        }
        if (errors.length > 1) {
          throw new AggregateError(errors, "Server shutdown failed");
        }
      })();
    }

    return shutdownPromise;
  };

  const handleSignal = (signal: NodeJS.Signals) => {
    app.log.info({ signal }, "Received shutdown signal");
    void shutdown().catch((error: unknown) => {
      app.log.error({ err: error, signal }, "Graceful shutdown failed");
      process.exitCode = 1;
    });
  };
  const onSigint = () => handleSignal("SIGINT");
  const onSigterm = () => handleSignal("SIGTERM");

  process.once("SIGINT", onSigint);
  process.once("SIGTERM", onSigterm);

  return { app, shutdown };
}
