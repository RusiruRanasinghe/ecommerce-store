import { NextRequest } from "next/server";
import { verifyAccessToken, JWTPayload } from "@/lib/jwt";
import { unauthorized, forbidden } from "@/lib/api-response";

type RouteHandler = (
  req: NextRequest,
  context: { params: Promise<Record<string, string>>; user: JWTPayload }
) => Promise<Response>;

export function withAuth(handler: RouteHandler) {
  return async (req: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) return unauthorized();

    try {
      const user = verifyAccessToken(token);
      return handler(req, { ...context, user });
    } catch {
      return unauthorized("Invalid or expired token");
    }
  };
}

export function withAdmin(handler: RouteHandler) {
  return async (req: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) return unauthorized();

    try {
      const user = verifyAccessToken(token);
      if (user.role !== "ADMIN") return forbidden("Admin access required");
      return handler(req, { ...context, user });
    } catch {
      return unauthorized("Invalid or expired token");
    }
  };
}
