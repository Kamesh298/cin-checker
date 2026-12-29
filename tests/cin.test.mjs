import test from "node:test";
import assert from "node:assert/strict";
import { checkCin } from "../src/cin.js";

const opts = { currentYear: 2026 };

test("accepts the example valid CIN and breaks it down", () => {
  const r = checkCin("L17110MH1973PLC019786", opts);
  assert.equal(r.status, "valid");
  assert.equal(r.segments.length, 6);
  assert.match(r.summary, /Maharashtra/);
  assert.match(r.summary, /1973/);
});

test("accepts a real-format unlisted private CIN (FileSure's own shape)", () => {
  const r = checkCin("U62013MH2023PTC411571", opts);
  assert.equal(r.status, "valid");
  assert.match(r.summary, /private limited/i);
});

test("handles messy pasting: spaces and lowercase", () => {
  const r = checkCin("  u62013mh2023ptc411571  ", opts);
  assert.equal(r.status, "valid");
  assert.equal(r.cleaned, "U62013MH2023PTC411571");
  assert.ok(r.notes.length >= 2);
});

test("empty input asks for a CIN instead of erroring", () => {
  assert.equal(checkCin("", opts).status, "empty");
  assert.equal(checkCin("   ", opts).status, "empty");
});

test("too short and too long explain the length", () => {
  const short = checkCin("U62013MH2023PTC41157", opts);
  assert.equal(short.status, "invalid");
  assert.match(short.problems[0].detail, /20/);
  const long = checkCin("U62013MH2023PTC4115711", opts);
  assert.equal(long.status, "invalid");
  assert.match(long.problems[0].title, /Too long/);
});

test("recognises an LLPIN as a different identifier", () => {
  for (const input of ["AAA-1234", "aaa-1234", "AAA1234"]) {
    const r = checkCin(input, opts);
    assert.equal(r.status, "llpin", input);
    assert.match(r.headline, /LLPIN/);
  }
});

test("recognises PAN and GSTIN shapes", () => {
  assert.equal(checkCin("ABCDE1234F", opts).status, "other-id");
  assert.equal(checkCin("27ABCDE1234F1Z5", opts).status, "other-id");
});

test("bad listing letter, state and type are each named", () => {
  const r = checkCin("X62013XX2023XXX411571", opts);
  assert.equal(r.status, "invalid");
  const titles = r.problems.map((p) => p.title).join(" | ");
  assert.match(titles, /L or U/);
  assert.match(titles, /state code/i);
  assert.match(titles, /company-type/i);
});

test("future and implausibly old years are rejected", () => {
  assert.equal(checkCin("U62013MH2099PTC411571", opts).status, "invalid");
  assert.equal(checkCin("U62013MH1200PTC411571", opts).status, "invalid");
});

test("letter O in a digit block is called out", () => {
  const r = checkCin("U62013MH2O23PTC411571", opts);
  assert.equal(r.status, "invalid");
  assert.match(r.problems.map((p) => p.title).join(), /Year/);
});

test("listed + private type does not add up", () => {
  const r = checkCin("L62013MH2023PTC411571", opts);
  assert.equal(r.status, "invalid");
  assert.match(r.problems.map((p) => p.title).join(), /private/);
});

test("legacy state spelling is recognised with a warning, not rejected", () => {
  const r = checkCin("U62013TS2023PTC411571", opts);
  assert.equal(r.status, "valid");
  assert.ok(r.problems.some((p) => p.warning));
});

test("000000 registration number is rejected", () => {
  assert.equal(checkCin("U62013MH2023PTC000000", opts).status, "invalid");
});
