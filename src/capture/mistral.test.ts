import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { euOrigin } from "./eu";
import {
  createEuExtractor,
  MistralEuExtractor,
  MistralEuTranscriber,
  StubTranscriber,
} from "./mistral";

const EU = "https://api.eu.mistral.ai";

describe("EU host", () => {
  it("accepts only the EU inference origin", () => {
    assert.equal(euOrigin(undefined), EU);
    assert.equal(euOrigin(`${EU}/`), EU);
    assert.throws(() => euOrigin("https://api.mistral.ai"), /mistral_base_must_be_eu/);
    assert.throws(() => euOrigin("https://api.us.mistral.ai"), /mistral_base_must_be_eu/);
  });

  it("does not name the global or US host in the server source", () => {
    const root = import.meta.dirname;
    const source = readdirSync(root)
      .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
      .map((name) => readFileSync(join(root, name), "utf8"))
      .join("\n");
    assert.equal(source.includes("https://api.mistral.ai"), false);
    assert.equal(source.includes("api.us.mistral.ai"), false);
    assert.equal(source.includes(EU), true);
  });
});

describe("Mistral calls", () => {
  it("sends a photo only to the EU chat endpoint", async () => {
    const calls: Array<{ url: string; body: string; authorization: string }> = [];
    const extractor = createEuExtractor({ MISTRAL_API_KEY: "test-key" }, async (url, init) => {
      const headers = new Headers(init?.headers);
      calls.push({
        url: String(url),
        body: String(init?.body),
        authorization: headers.get("authorization") ?? "",
      });
      return Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                name: "Vollmilch",
                quantity: 1,
                unit: "l",
                amountLabel: "1 l",
                bestBefore: "2026-12-24",
                confidence: 0.96,
                uncertainFields: [],
              }),
            },
          },
        ],
      });
    });
    const draft = await extractor.extractPhoto({
      bytes: Uint8Array.from([1, 2, 3]),
      mediaType: "image/jpeg",
      filename: "mhd.jpg",
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.url, `${EU}/v1/chat/completions`);
    assert.equal(calls[0]?.authorization, "Bearer test-key");
    const body = JSON.parse(calls[0]?.body ?? "{}") as {
      temperature: number;
      model: string;
      messages: Array<{ content: Array<{ image_url?: string }> }>;
    };
    assert.equal(body.temperature, 0);
    assert.equal(body.model, "mistral-small-latest");
    const photoFormat = JSON.parse(calls[0]?.body ?? "{}") as {
      response_format?: { json_schema?: { schema?: unknown; schema_definition?: unknown } };
    };
    assert.equal(photoFormat.response_format?.json_schema?.schema_definition, undefined);
    assert.equal(typeof photoFormat.response_format?.json_schema?.schema, "object");
    assert.equal(body.messages[1]?.content[1]?.image_url?.startsWith("data:image/jpeg;base64,"), true);
    assert.equal(JSON.stringify(body).includes("training"), false);
    assert.equal(draft.needsConfirmation, false);
    assert.equal(draft.items[0]?.name, "Vollmilch");
  });

  it("transcribes on the EU audio route, then parses items, with no file upload", async () => {
    const calls: Array<{ url: string; form: FormData | null; json: string | null }> = [];
    const extractor = createEuExtractor({ MISTRAL_API_KEY: "test-key" }, async (url, init) => {
      const target = String(url);
      calls.push({
        url: target,
        form: init?.body instanceof FormData ? init.body : null,
        json: typeof init?.body === "string" ? init.body : null,
      });
      if (target.endsWith("/v1/audio/transcriptions")) {
        return Response.json({ text: "zwei Milch und ein Brot" });
      }
      return Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                items: [
                  { name: "Milch", quantity: 2, unit: "Stück", amountLabel: "2 Stück", bestBefore: null, confidence: 0.93, uncertainFields: [] },
                  { name: "Brot", quantity: 1, unit: "Stück", amountLabel: "1 Stück", bestBefore: null, confidence: 0.91, uncertainFields: [] },
                ],
              }),
            },
          },
        ],
      });
    });
    const draft = await extractor.extractDictation({
      bytes: Uint8Array.from([9, 9]),
      mediaType: "audio/webm",
      filename: "liste.webm",
    });
    assert.deepEqual(
      calls.map((call) => call.url),
      [`${EU}/v1/audio/transcriptions`, `${EU}/v1/chat/completions`],
    );
    assert.equal(calls[0]?.form?.get("model"), "voxtral-mini-transcribe-3");
    assert.equal(calls[0]?.form?.get("language"), "de");
    assert.equal(calls[0]?.form?.get("file_id"), null);
    assert.ok(calls[0]?.form?.get("file"));
    assert.match(calls[1]?.json ?? "", /zwei Milch und ein Brot/);
    const dictationFormat = JSON.parse(calls[1]?.json ?? "{}") as {
      response_format?: { json_schema?: { schema?: unknown; schema_definition?: unknown } };
    };
    assert.equal(dictationFormat.response_format?.json_schema?.schema_definition, undefined);
    assert.equal(typeof dictationFormat.response_format?.json_schema?.schema, "object");
    assert.equal(draft.needsConfirmation, false);
    assert.equal(draft.transcript, "zwei Milch und ein Brot");
    assert.deepEqual(draft.items.map((item) => item.name), ["Milch", "Brot"]);
  });

  it("keeps a stub transcriber off the network and still parses with Mistral", async () => {
    const urls: string[] = [];
    const extractor = new MistralEuExtractor(
      "test-key",
      {},
      async (url) => {
        urls.push(String(url));
        return Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  items: [
                    { name: "Eier", quantity: 10, unit: "Stück", amountLabel: "10 Stück", bestBefore: null, confidence: 0.9, uncertainFields: [] },
                  ],
                }),
              },
            },
          ],
        });
      },
      new StubTranscriber("zehn Eier"),
    );
    const draft = await extractor.extractDictation({
      bytes: Uint8Array.from([1]),
      mediaType: "audio/wav",
      filename: "eier.wav",
    });
    assert.deepEqual(urls, [`${EU}/v1/chat/completions`]);
    assert.equal(draft.transcript, "zehn Eier");
    assert.equal(draft.items[0]?.name, "Eier");
  });

  it("refuses a non-EU base and a missing key before any request", () => {
    assert.throws(
      () => new MistralEuTranscriber("test-key", { MISTRAL_API_BASE: "https://api.mistral.ai" }),
      /mistral_base_must_be_eu/,
    );
    assert.throws(() => createEuExtractor({}), /missing_key/);
  });

  it("does not keep the upstream body when Mistral fails", async () => {
    const extractor = createEuExtractor({ MISTRAL_API_KEY: "test-key" }, async () => {
      return new Response("product photo bytes echoed", { status: 500 });
    });
    await assert.rejects(
      extractor.extractPhoto({ bytes: Uint8Array.from([1]), mediaType: "image/png", filename: "a.png" }),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message, "mistral");
        assert.equal(error.message.includes("photo"), false);
        return true;
      },
    );
  });
});
