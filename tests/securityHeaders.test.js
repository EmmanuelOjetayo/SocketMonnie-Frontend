import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const headers = readFileSync(new URL("../public/_headers", import.meta.url), "utf8");

test("SPA hosting headers include CSP and clickjacking protection", () => {
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /script-src 'self' https:\/\/checkout\.flutterwave\.com/);
  assert.match(headers, /connect-src 'self'[\s\S]*socketmonnie\.onrender\.com/);
  assert.match(headers, /frame-ancestors 'none'/);
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /X-Content-Type-Options: nosniff/);
  assert.match(headers, /Referrer-Policy: strict-origin-when-cross-origin/);
});
