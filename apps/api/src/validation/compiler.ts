import type { FastifyInstance } from "fastify";
import type { ZodType } from "zod";
import { RequestValidationError, toRequestPart, type RequestPart } from "./errors.js";

/** Shape of the descriptor Fastify passes to a validator compiler. */
type RouteSchemaDefinition = Parameters<
  NonNullable<FastifyInstance["validatorCompiler"]>
>[0];

/**
 * Structural check for a Zod schema.
 *
 * Zod schemas expose both `parse` and `safeParse`. Duck typing keeps the check
 * independent of Zod's internal class hierarchy.
 */
export function isZodSchema(value: unknown): value is ZodType {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { parse?: unknown }).parse === "function" &&
    typeof (value as { safeParse?: unknown }).safeParse === "function"
  );
}

/**
 * Validate arbitrary input against a Zod schema.
 *
 * Use this inside handlers for data Fastify cannot validate declaratively (for
 * example values derived from headers). Failures throw `RequestValidationError`,
 * which the central error handler turns into a standard 400 response.
 */
export function parseRequest<T>(
  schema: ZodType<T>,
  data: unknown,
  part: RequestPart = "body"
): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new RequestValidationError(result.error, part);
  }
  return result.data;
}

/**
 * Install a Zod-backed Fastify validator compiler.
 *
 * Routes declare Zod schemas in their normal `schema` option:
 *
 * ```ts
 * app.post("/api/v1/drafts", { schema: { body: draftBody } }, handler);
 * ```
 *
 * Fastify then validates `body`, `querystring`, and `params` before the handler
 * runs, rejects invalid input with HTTP 400 through the central error handler,
 * and replaces the request part with the parsed value (so defaults, trimming,
 * and coercion are applied). JSON Schema request validation is intentionally not
 * supported: every route uses the shared Zod schemas in `./schemas.ts`.
 */
export function registerValidation(app: FastifyInstance): void {
  app.setValidatorCompiler((routeSchema: RouteSchemaDefinition) => {
    const { schema, httpPart } = routeSchema;

    if (!isZodSchema(schema)) {
      throw new Error(
        `Unsupported request validation schema for ${httpPart ?? "request"}: ` +
          "CodeCraft API routes must declare Zod schemas (see src/validation/schemas.ts)."
      );
    }

    const part = toRequestPart(httpPart);

    return (data: unknown) => {
      const result = schema.safeParse(data);
      if (result.success) {
        return { value: result.data };
      }
      return { error: new RequestValidationError(result.error, part) };
    };
  });
}
