import assert from "node:assert/strict";
import test from "node:test";
import { createEventSchema } from "./event.validator.js";

const validEvent = {
  body: {
    title: "Konser Musim Panas",
    description: "Konser dengan lineup beberapa artis.",
    location: "Jakarta",
    event_date: "2026-12-10T18:00:00.000Z",
    status: "open",
    performances: JSON.stringify([
      { artist_id: 1, start_time: "18:00", end_time: "19:00", sort_order: 0 },
      { artist_id: 2, start_time: null, end_time: null, sort_order: 1 },
    ]),
  },
};

test("accepts multiple performers with optional end times", () => {
  const result = createEventSchema.safeParse(validEvent);

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.body.performances.length, 2);
    assert.equal(result.data.body.performances[1].start_time, null);
  }
});

test("rejects duplicate artists and lineup order values", () => {
  const input = structuredClone(validEvent);
  input.body.performances = JSON.stringify([
    { artist_id: 1, start_time: "18:00", end_time: null, sort_order: 0 },
    { artist_id: 1, start_time: "19:00", end_time: null, sort_order: 0 },
  ]);

  const result = createEventSchema.safeParse(input);

  assert.equal(result.success, false);
});

test("rejects an end time that is not after its start time", () => {
  const input = structuredClone(validEvent);
  input.body.performances = JSON.stringify([
    { artist_id: 1, start_time: "20:00", end_time: "19:00", sort_order: 0 },
  ]);

  const result = createEventSchema.safeParse(input);

  assert.equal(result.success, false);
});

test("rejects an end time when the start time is omitted", () => {
  const input = structuredClone(validEvent);
  input.body.performances = JSON.stringify([
    { artist_id: 1, start_time: null, end_time: "19:00", sort_order: 0 },
  ]);

  const result = createEventSchema.safeParse(input);

  assert.equal(result.success, false);
});

