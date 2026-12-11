import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { StudyRepository } from "../src/study.js";
import startServer from "../src/server.js";

const prisma = new PrismaClient();

// Mock only the local AI so tests run fast and deterministically against real PostgreSQL
const mockLocalAi = async (prompt: string) => `Local reply to -> ${prompt}`;
const study = new StudyRepository(prisma, mockLocalAi);

describe("Integration: PostgreSQL + Local AI + Graceful Shutdown", () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.message.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("persists user, session, messages, and cascades on user delete", async () => {
    const user = await study.createUser("Ana", "pt");
    const session = await study.startSession(user.id, "en");
    const reply = await study.chat(session.id, "Hello!");

    expect(reply.assistantMessage.role).toBe("assistant");
    expect(reply.assistantMessage.text).toContain("Hello!");

    await prisma.user.delete({ where: { id: user.id } });
    expect(await prisma.message.count()).toBe(0);
  });

  it("closes the HTTP server cleanly during graceful shutdown", async () => {
    const { app, shutdown } = await startServer(0);
    expect(app.server.listening).toBe(true);

    const firstShutdown = shutdown();
    const secondShutdown = shutdown();

    expect(secondShutdown).toBe(firstShutdown);
    await Promise.all([firstShutdown, secondShutdown]);
    expect(app.server.listening).toBe(false);
  });
});
