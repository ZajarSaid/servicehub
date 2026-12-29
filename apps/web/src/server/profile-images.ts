import "server-only";
import { createHash, randomUUID } from "node:crypto";

export class ProfileImageError extends Error {}

function config() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret || !/^[a-z0-9_-]+$/i.test(cloud)) {
    throw new ProfileImageError("Photo uploads are unavailable. Save without a new photo.");
  }
  return { cloud, key, secret };
}

async function cloudinary(publicId: string, upload?: { file: string; folder: string }) {
  const action = upload ? "upload" : "destroy";
  const { cloud, key, secret } = config();
  const signed = new URLSearchParams({
    public_id: publicId,
    timestamp: String(Math.floor(Date.now() / 1000)),
  });
  if (!upload) signed.set("invalidate", "true");
  else if (process.env.CLOUDINARY_FOLDER_MODE !== "fixed")
    signed.set("asset_folder", upload.folder);
  signed.sort();
  const body = new FormData();
  for (const [name, value] of signed) body.append(name, value);
  body.append("api_key", key);
  body.append(
    "signature",
    createHash("sha256")
      .update(Array.from(signed, ([name, value]) => name + "=" + value).join("&") + secret)
      .digest("hex"),
  );
  if (upload) body.append("file", upload.file);
  const response = await fetch("https://api.cloudinary.com/v1_1/" + cloud + "/image/" + action, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new ProfileImageError("The photo could not be saved. Please try again.");
  return response.json();
}

export async function uploadProfileImage(
  image: string,
  collection: "profiles" | "services" = "profiles",
) {
  const bytes = Buffer.from(image, "base64");
  if (
    bytes.length > 2 * 1024 * 1024 ||
    bytes.length < 4 ||
    bytes[0] !== 255 ||
    bytes[1] !== 216 ||
    bytes[2] !== 255 ||
    bytes.at(-2) !== 255 ||
    bytes.at(-1) !== 217
  ) {
    throw new ProfileImageError("Choose a JPG photo under 2 MB.");
  }
  const folder = (
    collection === "services"
      ? process.env.CLOUDINARY_SERVICE_FOLDER || "servicehub/services"
      : process.env.CLOUDINARY_FOLDER || "servicehub/profiles"
  ).replace(/\/+$/, "");
  if (!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(folder))
    throw new ProfileImageError("Photo uploads are unavailable.");
  const imagePublicId = folder + "/" + randomUUID();
  try {
    const result = await cloudinary(imagePublicId, {
      file: "data:image/jpeg;base64," + image,
      folder,
    });
    const imageUrl = typeof result.secure_url === "string" ? URL.parse(result.secure_url) : null;
    if (!imageUrl || imageUrl.protocol !== "https:" || result.public_id !== imagePublicId) {
      throw new ProfileImageError("The photo could not be saved. Please try again.");
    }
    return { imagePublicId, imageUrl: imageUrl.href };
  } catch (error) {
    if (
      !(error instanceof ProfileImageError) ||
      !error.message.startsWith("Photo uploads are unavailable")
    ) {
      await removeProfileImage(imagePublicId);
    }
    throw error;
  }
}

export async function removeProfileImage(publicId?: string | null) {
  if (!publicId) return;
  try {
    await cloudinary(publicId);
  } catch {
    console.warn("ServiceHub could not clean up an unused profile photo.");
  }
}
