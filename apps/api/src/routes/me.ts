import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { AuthenticatedUser } from "../auth/index.js";
import { ApiError } from "../errors/index.js";
import { createLearningRepository } from "../learning/repository.js";
import type { LearningRepository } from "../learning/types.js";
import {
  challengeIdSchema,
  recordRunBodySchema,
  saveDraftBodySchema,
  setTimeSpentBodySchema,
  updatePlanBodySchema
} from "../validation/index.js";

export interface MeRouteOptions {
  /** Override the persistence layer (tests inject an in-memory repository). */
  repository?: LearningRepository;
}

const challengeParamsSchema = z.object({ challengeId: challengeIdSchema });

function requireUser(request: FastifyRequest): AuthenticatedUser {
  if (!request.auth) {
    throw ApiError.unauthorized();
  }
  return request.auth;
}

/**
 * Authenticated learning-data routes.
 *
 * Every handler obtains the user id exclusively from `request.auth`, which is
 * populated by the JWT middleware from a cryptographically verified token.
 * No route accepts a user id in its path, query, or body.
 */
export function registerMeRoutes(
  app: FastifyInstance,
  options: MeRouteOptions = {}
): void {
  const repository = options.repository ?? createLearningRepository();

  app.get(
    "/me",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const user = requireUser(request);
      const snapshot = await repository.getSnapshot(user);
      return reply.header("Cache-Control", "private, no-store").send(snapshot);
    }
  );

  app.patch<{ Body: z.infer<typeof updatePlanBodySchema> }>(
    "/me",
    { preHandler: app.authenticate, schema: { body: updatePlanBodySchema } },
    async (request, reply) => {
      const user = requireUser(request);
      const plan = await repository.updatePlan(user, request.body.plan);
      return reply.header("Cache-Control", "private, no-store").send({ plan });
    }
  );

  app.put<{ Body: z.infer<typeof setTimeSpentBodySchema> }>(
    "/me/time",
    { preHandler: app.authenticate, schema: { body: setTimeSpentBodySchema } },
    async (request, reply) => {
      const user = requireUser(request);
      const seconds = await repository.setTimeSpent(user, request.body.seconds);
      return reply.header("Cache-Control", "private, no-store").send({ seconds });
    }
  );

  app.post<{ Body: z.infer<typeof recordRunBodySchema> }>(
    "/me/runs",
    { preHandler: app.authenticate, schema: { body: recordRunBodySchema } },
    async (request, reply) => {
      const user = requireUser(request);
      const body = request.body;
      const progress = await repository.recordRun(user, {
        runId: body.runId,
        challengeId: body.challengeId,
        passed: body.passed,
        total: body.total,
        durationMs: body.durationMs ?? null,
        activityDate: body.activityDate
      });
      return reply.header("Cache-Control", "private, no-store").send({ progress });
    }
  );

  app.put<{
    Params: { challengeId: string };
    Body: z.infer<typeof saveDraftBodySchema>;
  }>(
    "/me/drafts/:challengeId",
    {
      preHandler: app.authenticate,
      schema: {
        params: challengeParamsSchema,
        body: saveDraftBodySchema
      }
    },
    async (request, reply) => {
      const user = requireUser(request);
      const draft = await repository.saveDraft(
        user,
        request.params.challengeId,
        request.body.files
      );
      return reply.header("Cache-Control", "private, no-store").send({ draft });
    }
  );

  app.delete<{ Params: { challengeId: string } }>(
    "/me/drafts/:challengeId",
    {
      preHandler: app.authenticate,
      schema: { params: challengeParamsSchema }
    },
    async (request, reply) => {
      const user = requireUser(request);
      await repository.deleteDraft(user, request.params.challengeId);
      return reply.header("Cache-Control", "private, no-store").status(204).send();
    }
  );
}
