import { withAdmin } from "@/lib/auth-middleware";
import { generateUploadSignature } from "@/lib/cloudinary";
import { ok, serverError } from "@/lib/api-response";

export const GET = withAdmin(async () => {
  try {
    const signature = await generateUploadSignature("products");
    return ok(signature);
  } catch (err) {
    console.error(err);
    return serverError();
  }
});
