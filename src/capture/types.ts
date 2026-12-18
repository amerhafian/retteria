export const CAPTURE_FIELDS = ["name", "amount", "bestBefore"] as const;

export type CaptureField = (typeof CAPTURE_FIELDS)[number];

export type CaptureSource = "photo" | "dictation";

export type Amount = {
  quantity: number | null;
  unit: string | null;
  label: string;
};

export type CaptureItem = {
  name: string;
  amount: Amount;
  bestBefore: string | null;
  confidence: number;
  uncertainFields: CaptureField[];
};

export type CaptureDraft = {
  source: CaptureSource;
  items: CaptureItem[];
  needsConfirmation: boolean;
  transcript: string | null;
};

export type ImageInput = {
  bytes: Uint8Array;
  mediaType: string;
  filename: string;
};

export type AudioInput = {
  bytes: Uint8Array;
  mediaType: string;
  filename: string;
};

export type CaptureActor = {
  householdId: string;
};

export interface AiEntitlement {
  allowsCapture(actor: CaptureActor): Promise<boolean> | boolean;
}

export interface StockSink {
  commit(
    actor: CaptureActor,
    source: CaptureSource,
    items: CaptureItem[],
  ): Promise<void>;
}

export type CaptureDeps = {
  entitlement: AiEntitlement;
  stock: StockSink | null;
  extractPhoto: (image: ImageInput) => Promise<CaptureDraft>;
  extractDictation: (audio: AudioInput) => Promise<CaptureDraft>;
  fake: boolean;
  speech: "mistral-eu" | "fake";
  aiConfigured: boolean;
};
