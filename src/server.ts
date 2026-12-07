import http from "node:http";
import prisma from "./lib/prisma.js";

export default function startServer(port = 3000) {
  const server = http.createServer((_req, res) => {
    res.writeHead(200);
    res.end("offline-ai-language-tutor");
  });

  server.listen(port, "127.0.0.1");

  // Stop accepting new connections and close the DB pool cleanly
  const shutdown = async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  };

  process.once("SIGINT", () => void shutdown().finally(() => process.exit(0)));
  process.once("SIGTERM", () => void shutdown().finally(() => process.exit(0)));

  return { server, shutdown };
}
