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

  listUsers() {
    return this.prisma.user.findMany({
      orderBy: { id: "asc" },
    });
  }

  getUserById(id: string) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id },
      include: { sessions: true },
    });
  }

  startSession(userId: string, targetLang: string, localModel = "llama3.2:3b") {
    return this.prisma.session.create({
      data: { userId, targetLang, localModel },
    });
  }

  listSessions(userId?: string) {
    return this.prisma.session.findMany({
      where: userId ? { userId } : undefined,
      orderBy: { createdAt: "desc" },
    });
  }

  getSessionById(id: string) {
    return this.prisma.session.findUniqueOrThrow({
      where: { id },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
  }

  deleteSession(id: string) {
    return this.prisma.session.delete({
      where: { id },
    });
  }

  listMessages(sessionId: string) {
    return this.prisma.message.findMany({
      where: { sessionId },
      orderBy: { createdAt: "asc" },
    });
  }

  async chat(sessionId: string, userText: string) {
    const session = await this.prisma.session.findUniqueOrThrow({
      where: { id: sessionId },
    });

    const history = await this.prisma.message
      .findMany({
        where: { sessionId },
        orderBy: { createdAt: "asc" },
      })
      .then((messages) =>
        messages.map((m) => `${m.role}: ${m.text}`).join("\n"),
      );

    const context = `You are a language learning assistant. The user is learning ${session.targetLang}. You will respond in ${session.targetLang} and provide corrections if the user's input is incorrect.`;

    const userMessage = await this.prisma.message.create({
      data: { sessionId, role: "user", text: userText },
    });

    const aiReply = await this.askLocalAi(
      `${context}\nHistory:\n${history}\nUser said: ${userText}`,
    );

    const assistantMessage = await this.prisma.message.create({
      data: { sessionId, role: "assistant", text: aiReply },
    });

    return { userMessage, assistantMessage };
  }
}
