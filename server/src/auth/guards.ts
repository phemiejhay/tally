import type { FastifyReply, FastifyRequest } from "fastify";

// Is the caller logged in? Fills request.user from the token, or answers 401.
export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    await request.jwtVerify();
  } catch {
    return reply.code(401).send({ error: "Please log in again." });
  }
}

// Use after authenticate. Only owners get through.
export async function requireOwner(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (request.user.role !== "owner") {
    return reply.code(403).send({ error: "Only the owner can do this." });
  }
}
