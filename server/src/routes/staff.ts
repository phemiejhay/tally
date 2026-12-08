import { randomUUID } from "node:crypto";
import type { FastifyPluginAsync } from "fastify";
import { pool } from "../db.js";
import { hashPassword } from "../auth/password.js";
import { authenticate, requireOwner } from "../auth/guards.js";

const EMAIL_PATTERN = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$";

export const staffRoutes: FastifyPluginAsync = async (app) => {
  const ownerOnly = [authenticate, requireOwner];

  // The owner adds a staff member to THEIR OWN shop
  app.post<{ Body: { name: string; email: string; password: string } }>(
    "/staff",
    {
      preHandler: ownerOnly,
      schema: {
        body: {
          type: "object",
          required: ["name", "email", "password"],
          additionalProperties: false,
          properties: {
            name: { type: "string", minLength: 1, maxLength: 80 },
            email: { type: "string", pattern: EMAIL_PATTERN, maxLength: 200 },
            password: { type: "string", minLength: 8, maxLength: 200 },
          },
        },
      },
    },
    async (request, reply) => {
      const id = randomUUID();
      const name = request.body.name.trim();
      const email = request.body.email.trim().toLowerCase();
      const passwordHash = await hashPassword(request.body.password);

      try {
        await pool.query(
          `insert into users (id, shop_id, name, email, password_hash, role, created_at)
           values ($1, $2, $3, $4, $5, 'staff', $6)`,
          // shop_id comes from the verified token, never from the request body
          [id, request.user.shopId, name, email, passwordHash, Date.now()],
        );
      } catch (err) {
        if ((err as { code?: string }).code === "23505") {
          return reply
            .code(409)
            .send({ error: "That email is already registered." });
        }
        throw err;
      }

      return reply.code(201).send({ id, name, email, role: "staff" });
    },
  );

  app.get("/staff", { preHandler: ownerOnly }, async (request) => {
    const { rows } = await pool.query(
      "select id, name, email, role from users where shop_id = $1 order by created_at",
      [request.user.shopId],
    );
    return rows;
  });
};
