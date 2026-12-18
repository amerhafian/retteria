import type { CaptureActor, CaptureItem, CaptureSource, StockSink } from "./types.ts";

export type SessionLine = {
  householdId: string;
  source: CaptureSource;
  item: CaptureItem;
};

/** Dev stand-in. The household stock module replaces this. */
export class MemoryStock implements StockSink {
  readonly lines: SessionLine[] = [];

  async commit(actor: CaptureActor, source: CaptureSource, items: CaptureItem[]): Promise<void> {
    for (const item of items) {
      this.lines.push({ householdId: actor.householdId, source, item });
    }
  }
}
