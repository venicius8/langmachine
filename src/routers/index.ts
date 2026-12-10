import { FastifyPluginAsync } from "fastify";
import { StudyRepository } from "../study.js";
import prisma from "../lib/prisma.js";
import { askLocalAi } from "../lib/ai.js";

const study = new StudyRepository(prisma, askLocalAi);

const indexRouter: FastifyPluginAsync = async (app) => {
  app.get("/", async () => {
    return { message: "offline-ai-language-tutor" };
  });

  app.get("/health", async () => {
    return { status: "ok" };
  });

  // Routes for Users
  app.get("/users", async () => {
    const users = await study.listUsers();
    return { data: users };
  });

  app.get<{ Params: { id: string } }>("/users/:id", async (req) => {
    const user = await study.getUserById(req.params.id);
    return { data: user };
  });

  app.post<{ Body: { name: string; nativeLang: string } }>(
    "/users",
    async (req, reply) => {
      const user = await study.createUser(req.body.name, req.body.nativeLang);
      return reply.code(201).send({ data: user });
    },
  );

  // Routes for Sessions
  app.get<{ Querystring: { userId?: string } }>("/sessions", async (req) => {
    const sessions = await study.listSessions(req.query.userId);
    return { data: sessions };
  });

  app.get<{ Params: { id: string } }>("/sessions/:id", async (req) => {
    const session = await study.getSessionById(req.params.id);
    return { data: session };
  });

  app.post<{
    Params: { userId: string };
    Body: { targetLang: string; localModel?: string };
  }>("/users/:userId/sessions", async (req, reply) => {
    const session = await study.startSession(
      req.params.userId,
      req.body.targetLang,
      req.body.localModel,
    );
    return reply.code(201).send({ data: session });
  });

  app.delete<{ Params: { id: string } }>(
    "/sessions/:id",
    async (req, reply) => {
      await study.deleteSession(req.params.id);
      return reply.code(204).send();
    },
  );

  // Routes for Messages (Chat turns inside a Session)
  app.get<{ Params: { sessionId: string } }>(
    "/sessions/:sessionId/messages",
    async (req) => {
      const messages = await study.listMessages(req.params.sessionId);
      return { data: messages };
    },
  );

  app.post<{
    Params: { sessionId: string };
    Body: { text: string };
  }>("/sessions/:sessionId/messages", async (req, reply) => {
    const result = await study.chat(req.params.sessionId, req.body.text);
    return reply.code(201).send({ data: result });
  });
};

export default indexRouter;
