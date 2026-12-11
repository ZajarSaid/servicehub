import { afterEach, expect, it, vi } from "vitest";
import { sendProviderApprovalEmail } from "../../apps/web/src/server/auth/mail";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("submits approval instructions and surfaces a delivery rejection", async () => {
  vi.stubEnv("RESEND_API_KEY", "test-key");
  vi.stubEnv("AUTH_EMAIL_FROM", "servicehub@example.com");
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);

  await sendProviderApprovalEmail("provider@example.com", "provider-id", 2);

  const [, request] = fetchMock.mock.calls[0];
  expect(new Headers(request?.headers).get("Idempotency-Key")).toBe(
    "provider-approval/provider-id/2",
  );
  expect(JSON.parse(String(request?.body))).toMatchObject({
    to: ["provider@example.com"],
    subject: expect.stringContaining("approved"),
    text: expect.stringContaining("create and publish services"),
  });

  fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(sendProviderApprovalEmail("provider@example.com", "provider-id", 3)).rejects.toThrow(
    "HTTP 503",
  );
});
