import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withAdmin } from "@/lib/auth-middleware";
import { ok, created, badRequest, serverError } from "@/lib/api-response";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });
    return ok(categories);
  } catch (err) {
    console.error(err);
    return serverError();
  }
}

const createCategorySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/, "Slug must be lowercase with hyphens only"),
});

export const POST = withAdmin(async (req: NextRequest) => {
  try {
    const body = await req.json();
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten());

    const category = await prisma.category.create({ data: parsed.data });
    return created(category);
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
