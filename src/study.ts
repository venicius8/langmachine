import { PrismaClient } from "@prisma/client";

export type LocalAiFn = (prompt: string) => Promise<string>;

export class StudyRepository {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly askLocalAi: LocalAiFn,
  ) {}

  createUser(name: string, nativeLang: string) {
    return this.prisma.user.create({ data: { name, nativeLang } });
  }

  startSession(userId: string, targetLang: string, localModel = "llama3.2:3b") {
    return this.prisma.session.create({
      data: { userId, targetLang, localModel },
    });
  }

  async chat(sessionId: string, userText: string) {
    const session = await this.prisma.session.findUniqueOrThrow({
      where: { id: sessionId },
    });

    // Persist the learner's message before calling the local model
    await this.prisma.message.create({
      data: { sessionId, role: "user", text: userText },
    });

    const aiReply = await this.askLocalAi(
      `Target language: ${session.targetLang}. Learner said: ${userText}`,
    );

    return this.prisma.message.create({
      data: { sessionId, role: "assistant", text: aiReply },
    });
  }
}
