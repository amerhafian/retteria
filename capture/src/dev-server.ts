import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createEuCaptureDeps } from "./deps.ts";
import { handleCapture } from "./handler.ts";
import { MemoryStock } from "./memory-stock.ts";
import { CaptureFailure } from "./mistral.ts";
import { applyConfirmation, normalizeItem } from "./policy.ts";
import type { AudioInput, CaptureDeps, ImageInput } from "./types.ts";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "../web");
const staticFiles: Record<string, string> = {
  "/": "index.html",
  "/index.html": "index.html",
  "/capture.js": "capture.js",
  "/capture.css": "capture.css",
};

export function createDevDeps(env: NodeJS.ProcessEnv = process.env): CaptureDeps {
  if (env.NODE_ENV === "production" && env.CAPTURE_FAKE === "1") {
    throw new Error("CAPTURE_FAKE is not allowed in production");
  }
  const allow = env.CAPTURE_ALLOW_AI === "1" || env.CAPTURE_FAKE === "1";
  const entitlement = { allowsCapture: () => allow };
  const stock = new MemoryStock();
  if (env.CAPTURE_FAKE === "1") {
    return {
      entitlement,
      stock,
      extractPhoto: fakePhoto,
      extractDictation: fakeDictation,
      fake: true,
      speech: "fake",
      aiConfigured: false,
    };
  }
  try {
    return createEuCaptureDeps(env, entitlement, stock);
  } catch (error) {
    if (error instanceof Error && error.message === "mistral_base_must_be_eu") throw error;
    return {
      entitlement,
      stock,
      extractPhoto: () => Promise.reject(new CaptureFailure("missing_key")),
      extractDictation: () => Promise.reject(new CaptureFailure("missing_key")),
      fake: false,
      speech: "mistral-eu",
      aiConfigured: false,
    };
  }
}

function fakePhoto(image: ImageInput) {
  const unsure = image.filename.toLowerCase().includes("unsure");
  return Promise.resolve(
    applyConfirmation({
      source: "photo",
      transcript: null,
      needsConfirmation: false,
      items: [
        normalizeItem(
          unsure
            ? {
                name: "Joghurt",
                quantity: null,
                unit: null,
                amountLabel: "",
                bestBefore: null,
                confidence: 0.42,
                uncertainFields: ["amount", "bestBefore"],
              }
            : {
                name: "Vollmilch",
                quantity: 1,
                unit: "l",
                amountLabel: "1 l",
                bestBefore: "2026-12-24",
                confidence: 0.96,
                uncertainFields: [],
              },
          "photo",
        ),
      ],
    }),
  );
}

function fakeDictation(audio: AudioInput) {
  const unsure = audio.filename.toLowerCase().includes("unsure");
  const items = unsure
    ? [
        normalizeItem(
          {
            name: "Käse",
            quantity: null,
            unit: null,
            amountLabel: "",
            bestBefore: null,
            confidence: 0.4,
            uncertainFields: ["amount"],
          },
          "dictation",
        ),
      ]
    : [
        normalizeItem(
          {
            name: "Milch",
            quantity: 2,
            unit: "Stück",
            amountLabel: "2 Stück",
            bestBefore: null,
            confidence: 0.93,
            uncertainFields: [],
          },
          "dictation",
        ),
        normalizeItem(
          {
            name: "Brot",
            quantity: 1,
            unit: "Stück",
            amountLabel: "1 Stück",
            bestBefore: null,
            confidence: 0.91,
            uncertainFields: [],
          },
          "dictation",
        ),
      ];
  return Promise.resolve(
    applyConfirmation({ source: "dictation", items, needsConfirmation: false, transcript: unsure ? "" : "zwei Milch und ein Brot" }),
  );
}

export function startDevServer(port: number, deps: CaptureDeps = createDevDeps()) {
  const server = createServer(async (req, res) => {
    try {
      await route(req, res, deps);
    } catch (error) {
      console.error("dev_server_failed", error instanceof Error ? error.name : "unknown");
      res.statusCode = 500;
      res.end("capture_failed");
    }
  });
  return new Promise<ReturnType<typeof createServer>>((resolve) => {
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

async function route(req: IncomingMessage, res: ServerResponse, deps: CaptureDeps) {
  const host = req.headers.host ?? "127.0.0.1";
  const url = new URL(req.url ?? "/", `http://${host}`);
  if (req.method === "GET" && url.pathname === "/favicon.ico") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method === "GET" && staticFiles[url.pathname]) {
    const fileName = staticFiles[url.pathname];
    if (!fileName) return;
    const body = await readFile(join(webRoot, fileName));
    res.statusCode = 200;
    res.setHeader("Content-Type", contentType(fileName));
    res.setHeader("Cache-Control", "no-store");
    res.end(body);
    return;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const raw = Buffer.concat(chunks);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(", "));
  }
  const request = new Request(url, {
    method: req.method,
    headers,
    body: raw.length > 0 ? raw : undefined,
  });
  const response = await handleCapture(request, deps);
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(Buffer.from(await response.arrayBuffer()));
}

function contentType(fileName: string): string {
  if (fileName.endsWith(".css")) return "text/css; charset=utf-8";
  if (fileName.endsWith(".js")) return "text/javascript; charset=utf-8";
  return "text/html; charset=utf-8";
}

const invoked = process.argv[1] ? resolve(process.argv[1]) : "";
const isDirectRun = invoked === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const port = Number(process.env.PORT ?? 4173);
  const deps = createDevDeps();
  await startDevServer(port, deps);
  console.log(`capture dev http://127.0.0.1:${port} fake=${deps.fake} speech=${deps.speech}`);
}
