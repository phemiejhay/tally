import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import { env } from "./env.js";
import { authRoutes } from "./routes/auth.js";
import { staffRoutes } from "./routes/staff.js";
import { syncRoutes } from "./routes/sync.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: env.corsOrigins });
  await app.register(jwt, { secret: env.jwtSecret, sign: { expiresIn: "7d" } });

  app.get("/health", async () => ({ ok: true }));

  await app.register(authRoutes);
  await app.register(staffRoutes);
  await app.register(syncRoutes);

  return app;
}
