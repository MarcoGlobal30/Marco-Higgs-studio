import { requireUser } from "@/lib/auth";
import { HttpError, handle, json, rateLimit } from "@/lib/http";
import { provider, providerMessage } from "@/lib/providers";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 8 * 1024 * 1024;

export const POST = handle(async (req) => {
  const user = await requireUser();
  rateLimit(req, `upload:${user.id}`, 30, 60 * 1000);

  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Choose an image to upload.");
  if (!TYPES.includes(file.type)) throw new HttpError(400, "Use a JPEG, PNG or WebP image.");
  if (file.size > MAX_BYTES) throw new HttpError(413, "That image is over 8 MB. Use a smaller one.");

  try {
    return json({ url: await provider().upload(file) });
  } catch (e) {
    console.error(e);
    throw new HttpError(502, `The upload didn't go through: ${providerMessage(e)}`);
  }
});
