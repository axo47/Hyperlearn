import { expect, test } from "vitest";
import { readEvents } from "./stream";

test("recolle un message coupé en morceaux", async () => {
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (const s of ['data: {"a"', ':1}\n', '\ndata: {"a":2}\n\n']) c.enqueue(new TextEncoder().encode(s));
      c.close();
    },
  });
  const events: unknown[] = [];
  await readEvents(body, (e) => events.push(e));
  expect(events).toEqual([{ a: 1 }, { a: 2 }]);
});
