import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, serverError } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const refreshToken = req.cookies.get("refreshToken")?.value;
    if (refreshToken) {
      await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
    }

    const response = ok({ message: "Logged out" });
    response.cookies.set("refreshToken", "", { maxAge: 0, path: "/" });
    return response;
  } catch (err) {
    console.error(err);
    return serverError();
  }
}
