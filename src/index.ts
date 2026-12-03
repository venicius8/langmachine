import http from "node:http";
import { PrismaClient } from "@prisma/client";
import { StudyRepository } from "./study.js";

const prisma = new PrismaClient();

// Offline local LLM call (e.g., Ollama running on localhost:11434)
const askLocalAi = async (prompt: string): Promise<string> => {
  const res = await fetch("http://127.0.0.1:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "llama3.2:3b", prompt, stream: false }),
  });
  const data = (await res.json()) as { response?: string };
  return data.response ?? "";
};

export const study = new StudyRepository(prisma, askLocalAi);

export function startServer(port = 3000) {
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

if (process.env.NODE_ENV !== "test") {
  startServer();
}
