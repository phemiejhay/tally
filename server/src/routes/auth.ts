import { randomUUID } from "node:crypto";
import type { FastifyPluginAsync } from "fastify";
import { pool, withTransaction } from "../db.js";
import { hashPassword, verifyPassword } from "../auth/password.js";
import { authenticate } from "../auth/guards.js";

const EMAIL_PATTERN = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$";

interface UserRow {
  id: string;
  shop_id: string;
  name: string;
  email: string;
  role: "owner" | "staff";
  shop_name: string;
  password_hash: string;
}

const publicUser = (u: UserRow) => ({
  id: u.id,
  shopId: u.shop_id,
  shopName: u.shop_name,
  name: u.name,
  email: u.email,
  role: u.role,
});

export const authRoutes: FastifyPluginAsync = async (app) => {
  // Creates a new shop and its owner account
  app.post<{
    Body: { shopName: string; name: string; email: string; password: string };
  }>(
    "/auth/register",
    {
      schema: {
        body: {
          type: "object",
          required: ["shopName", "name", "email", "password"],
          additionalProperties: false,
          properties: {
            shopName: { type: "string", minLength: 1, maxLength: 80 },
            name: { type: "string", minLength: 1, maxLength: 80 },
            email: { type: "string", pattern: EMAIL_PATTERN, maxLength: 200 },
            password: { type: "string", minLength: 8, maxLength: 200 },
          },
        },
      },
    },
    async (request, reply) => {
      const { shopName, name, password } = request.body;
      const email = request.body.email.trim().toLowerCase();

      const shopId = randomUUID();
      const userId = randomUUID();
      const now = Date.now();
      const passwordHash = await hashPassword(password);

      try {
        await withTransaction(async (client) => {
          await client.query(
            "insert into shops (id, name, created_at) values ($1, $2, $3)",
            [shopId, shopName.trim(), now],
          );
          await client.query(
            `insert into users (id, shop_id, name, email, password_hash, role, created_at)
             values ($1, $2, $3, $4, $5, 'owner', $6)`,
            [userId, shopId, name.trim(), email, passwordHash, now],
          );
        });
      } catch (err) {
        if ((err as { code?: string }).code === "23505") {
          return reply
            .code(409)
            .send({ error: "That email is already registered." });
        }
        throw err;
      }

      const token = app.jwt.sign({ sub: userId, shopId, role: "owner" });
      return reply.code(201).send({
        token,
        user: {
          id: userId,
          shopId,
          shopName: shopName.trim(),
          name: name.trim(),
          email,
          role: "owner",
        },
      });
    },
  );

  app.post<{ Body: { email: string; password: string } }>(
    "/auth/login",
    {
      schema: {
        body: {
          type: "object",
          required: ["email", "password"],
          additionalProperties: false,
          properties: {
            email: { type: "string", maxLength: 200 },
            password: { type: "string", maxLength: 200 },
          },
        },
      },
    },
    async (request, reply) => {
      const email = request.body.email.trim().toLowerCase();
      const { rows } = await pool.query<UserRow>(
        `select u.id, u.shop_id, u.name, u.email, u.role, u.password_hash, s.name as shop_name
         from users u join shops s on s.id = u.shop_id
         where u.email = $1`,
        [email],
      );
      const user = rows[0];

      // One message for both "no such email" and "wrong password", so nobody can probe which emails exist
      if (
        !user ||
        !(await verifyPassword(request.body.password, user.password_hash))
      ) {
        return reply.code(401).send({ error: "Wrong email or password." });
      }

      const token = app.jwt.sign({
        sub: user.id,
        shopId: user.shop_id,
        role: user.role,
      });
      return { token, user: publicUser(user) };
    },
  );

  // Who am I? (also how the app will check a saved token is still valid)
  app.get("/me", { preHandler: authenticate }, async (request, reply) => {
    const { rows } = await pool.query<UserRow>(
      `select u.id, u.shop_id, u.name, u.email, u.role, u.password_hash, s.name as shop_name
       from users u join shops s on s.id = u.shop_id
       where u.id = $1`,
      [request.user.sub],
    );
    if (!rows[0])
      return reply.code(401).send({ error: "Please log in again." });
    return publicUser(rows[0]);
  });
};
