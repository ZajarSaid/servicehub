import { createHash } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { removeProfileImage, uploadProfileImage } from "../../apps/web/src/server/profile-images";

vi.mock("server-only", () => ({}));

const image = Buffer.from([255, 216, 255, 217]).toString("base64");
const send = vi.fn(async (_url: string, { body }: { body: FormData }) =>
  Response.json({
    public_id: body.get("public_id"),
    secure_url: "https://example.invalid/photo.jpg",
  }),
);

beforeEach(() => {
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "example");
  vi.stubEnv("CLOUDINARY_API_KEY", "test-key");
  vi.stubEnv("CLOUDINARY_API_SECRET", "test-secret");
  vi.stubEnv("CLOUDINARY_FOLDER_MODE", undefined);
  vi.stubEnv("CLOUDINARY_FOLDER", undefined);
  vi.stubEnv("CLOUDINARY_SERVICE_FOLDER", undefined);
  vi.stubGlobal("fetch", send);
});
afterEach(() => {
  send.mockClear();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each(["profiles", "services"] as const)(
  "signs the dynamic folder and preserves %s IDs",
  async (collection) => {
    const { imagePublicId } = await uploadProfileImage(image, collection);
    const folder = "servicehub/" + collection;
    const body = send.mock.calls[0][1].body;
    expect(body.get("asset_folder")).toBe(folder);
    expect(imagePublicId.split("/").slice(0, -1).join("/")).toBe(folder);
    expect(body.get("signature")).toBe(
      createHash("sha256")
        .update(
          "asset_folder=" +
            folder +
            "&public_id=" +
            imagePublicId +
            "&timestamp=" +
            body.get("timestamp") +
            "test-secret",
        )
        .digest("hex"),
    );
    await removeProfileImage(imagePublicId);
    const [url, request] = send.mock.calls[1];
    expect(url).toMatch(/\/image\/destroy$/);
    expect(request.body.get("public_id")).toBe(imagePublicId);
    expect(request.body.has("asset_folder")).toBe(false);
    expect(request.body.get("invalidate")).toBe("true");
  },
);

it("uses separate custom folders and trims trailing slashes", async () => {
  vi.stubEnv("CLOUDINARY_FOLDER", "custom/people/");
  vi.stubEnv("CLOUDINARY_SERVICE_FOLDER", "custom/covers/");
  await uploadProfileImage(image);
  await uploadProfileImage(image, "services");
  expect(send.mock.calls.map(([, request]) => request.body.get("asset_folder"))).toEqual([
    "custom/people",
    "custom/covers",
  ]);
});

it("keeps fixed mode compatible with public ID folder placement", async () => {
  vi.stubEnv("CLOUDINARY_FOLDER_MODE", "fixed");
  const { imagePublicId } = await uploadProfileImage(image);
  expect(imagePublicId).toMatch(/^servicehub\/profiles\//);
  expect(send.mock.calls[0][1].body.has("asset_folder")).toBe(false);
});

it("rejects an empty folder path before contacting Cloudinary", async () => {
  vi.stubEnv("CLOUDINARY_FOLDER", "///");
  await expect(uploadProfileImage(image)).rejects.toThrow("unavailable");
  expect(send).not.toHaveBeenCalled();
});
