import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { sendEmail } from "./sequenzy";

describe("Sequenzy email sender", () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.SEQUENZY_API_KEY;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) {
      delete process.env.SEQUENZY_API_KEY;
    } else {
      process.env.SEQUENZY_API_KEY = originalKey;
    }
  });

  it("posts transactional payload to Sequenzy API", async () => {
    process.env.SEQUENZY_API_KEY = "seq_live_test";
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response(JSON.stringify({ success: true, emailSendId: "send_1" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const result = await sendEmail({
      to: "user@example.com",
      subject: "Hello",
      html: "<p>Welcome</p>",
    });

    assert.equal(capturedUrl, "https://api.sequenzy.com/api/v1/transactional/send");
    assert.equal(result?.emailSendId, "send_1");
    assert.equal(
      (capturedInit?.headers as Record<string, string> | undefined)?.Authorization,
      "Bearer seq_live_test"
    );
    const parsed = JSON.parse(String(capturedInit?.body));
    assert.equal(parsed.to, "user@example.com");
    assert.equal(parsed.subject, "Hello");
    assert.equal(parsed.body, "<p>Welcome</p>");
  });

  it("throws on API failure without leaking key", async () => {
    process.env.SEQUENZY_API_KEY = "seq_live_secret_value";
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ success: false, error: "Invalid API key" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    await assert.rejects(
      () => sendEmail({ to: "user@example.com", subject: "Hi", text: "Plain <text>" }),
      (err: Error) => {
        assert.match(err.message, /401/);
        assert.match(err.message, /Invalid API key/);
        assert.ok(!err.message.includes("seq_live_secret_value"));
        return true;
      }
    );
  });
});
