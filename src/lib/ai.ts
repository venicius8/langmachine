import { StudyRepository } from "../study.js";
import prisma from "../lib/prisma.js";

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

const study = new StudyRepository(prisma, askLocalAi);

export { askLocalAi, study };
