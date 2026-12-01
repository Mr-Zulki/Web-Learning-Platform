import type { preHandlerHookHandler } from "fastify";
import type { AuthenticatedUser } from "./types.js";

declare module "fastify" {
  interface FastifyRequest {
    /**
     * Identity derived from a verified Supabase access token.
     * `null` on public routes or when authentication has not run.
     */
    auth: AuthenticatedUser | null;
  }

  interface FastifyInstance {
    /** Pre-handler enforcing a valid Supabase access token. */
    authenticate: preHandlerHookHandler;
  }
}
