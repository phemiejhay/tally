import "@fastify/jwt";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { sub: string; shopId: string; role: "owner" | "staff" };
    user: { sub: string; shopId: string; role: "owner" | "staff" };
  }
}
