import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { createEuCaptureDeps } from "../src/deps.ts";
import { handleCapture } from "../src/handler.ts";
import { MemoryStock } from "../src/memory-stock.ts";
import type { CaptureDeps } from "../src/types.ts";

const stock = new MemoryStock();

function allow(): CaptureDeps["entitlement"] {
  return { allowsCapture: () => true };
}

describe("HTTP", () => {
  it("hides capture when the household is outside the trial and the subscription", async () => {
    let called = false;
    const deps = createEuCaptureDeps(
      { MISTRAL_API_KEY: "test-key" },
      { allowsCapture: () => false },
      stock,
      async () => {
        called = true;
        return new Response("nope");
      },
    );
    const response = await handleCapture(photoRequest("haushalt", "milch.png"), deps);
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "ai_not_included" });
    assert.equal(called, false);
  });

  it("reports health without revealing the key", async () => {
    const deps = createEuCaptureDeps({ MISTRAL_API_KEY: "test-key" }, allow(), stock, async () => new Response(""));
    const response = await handleCapture(new Request("http://app.test/api/capture/health"), deps);
    const body = await response.json();
    assert.equal(body.eu, "https://api.eu.mistral.ai");
    assert.equal(body.speech, "mistral-eu");
    assert.equal(JSON.stringify(body).includes("test-key"), false);
  });

  it("rejects a missing household, a bad type, and a photo commit without a date", async () => {
    const deps = createEuCaptureDeps({ MISTRAL_API_KEY: "test-key" }, allow(), null, async () => new Response(""));
    const missing = await handleCapture(photoRequest("", "milch.png"), deps);
    assert.equal(missing.status, 400);

    const form = new FormData();
    form.set("householdId", "haushalt");
    form.set("file", new File(["hello"], "note.txt", { type: "text/plain" }));
    const badType = await handleCapture(new Request("http://app.test/api/capture/photo", { method: "POST", body: form }), deps);
    assert.equal(badType.status, 400);

    const commit = await handleCapture(
      new Request("http://app.test/api/capture/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdId: "haushalt",
          source: "photo",
          items: [{ name: "Milch", amount: { quantity: 1, unit: "l", label: "1 l" }, bestBefore: null, confidence: 1, uncertainFields: [] }],
        }),
      }),
      deps,
    );
    assert.equal(commit.status, 400);
    assert.deepEqual(await commit.json(), { error: "photo_best_before_required" });
  });

  it("commits a corrected dictation into the stock sink", async () => {
    const memory = new MemoryStock();
    const deps = createEuCaptureDeps({ MISTRAL_API_KEY: "test-key" }, allow(), memory, async () => new Response(""));
    const response = await handleCapture(
      new Request("http://app.test/api/capture/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdId: "haushalt",
          source: "dictation",
          items: [
            { name: "Milch", amount: { quantity: 2, unit: "Stück", label: "2 Stück" }, bestBefore: null, confidence: 0.4, uncertainFields: ["amount"] },
          ],
        }),
      }),
      deps,
    );
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.committed, true);
    assert.equal(memory.lines[0]?.householdId, "haushalt");
    assert.equal(memory.lines[0]?.item.name, "Milch");
  });
});

function photoRequest(householdId: string, filename: string): Request {
  const form = new FormData();
  form.set("householdId", householdId);
  form.set("file", new File([Uint8Array.from([1, 2, 3])], filename, { type: "image/png" }));
  return new Request("http://app.test/api/capture/photo", { method: "POST", body: form });
}

describe("dev server", () => {
  it("serves the capture screen and the fake confident and unsure paths", async () => {
    const { createDevDeps, startDevServer } = await import("../src/dev-server.ts");
    const deps = createDevDeps({ CAPTURE_FAKE: "1", NODE_ENV: "test" });
    const server = await startDevServer(0, deps);
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const base = `http://127.0.0.1:${address.port}`;
    try {
      const page = await fetch(`${base}/`);
      assert.equal(page.status, 200);
      const html = await page.text();
      assert.match(html, /Foto auswerten/);
      assert.match(html, /gesprochene Einkaufsliste/);
      const favicon = await fetch(`${base}/favicon.ico`);
      assert.equal(favicon.status, 204);

      const png = await readFile(new URL("./fixtures/milch.png", import.meta.url));
      const sure = await postFile(base, "/api/capture/photo", "milch.png", "image/png", png);
      assert.equal(sure.needsConfirmation, false);
      assert.equal(sure.items[0].name, "Vollmilch");

      const unsure = await postFile(base, "/api/capture/photo", "unsure.png", "image/png", png);
      assert.equal(unsure.needsConfirmation, true);

      const wav = await readFile(new URL("./fixtures/einkauf.wav", import.meta.url));
      const spoken = await postFile(base, "/api/capture/dictation", "einkauf.wav", "audio/wav", wav);
      assert.equal(spoken.needsConfirmation, false);
      assert.deepEqual(spoken.items.map((item: { name: string }) => item.name), ["Milch", "Brot"]);

      const commit = await fetch(`${base}/api/capture/commit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ householdId: "demo", source: "dictation", items: spoken.items }),
      });
      assert.equal(commit.status, 200);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  });
});

async function postFile(base: string, path: string, filename: string, type: string, bytes: Buffer) {
  const form = new FormData();
  form.set("householdId", "demo");
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  form.set("file", new File([copy], filename, { type }));
  const response = await fetch(`${base}${path}`, { method: "POST", body: form });
  assert.equal(response.status, 200);
  return response.json();
}
