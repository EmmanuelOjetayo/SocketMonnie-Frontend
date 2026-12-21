import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("frontend privileged MFA service and login flow are wired", () => {
  const authService = read("../src/services/auth.js");
  const authContext = read("../src/context/AuthContext.jsx");
  const loginPage = read("../src/pages/auth/Login.jsx");

  assert.match(authService, /export async function verifyAdminMfa/);
  assert.match(authService, /\/auth\/verify-admin-mfa/);

  assert.match(authContext, /verifyAdminMfa/);
  assert.match(authContext, /mfaRequired/);
  assert.match(authContext, /!res\?\.data\?\.mfaRequired[\s\S]{0,120}authenticate/);

  assert.match(loginPage, /mfaRequired/);
  assert.match(loginPage, /verifyAdminMfa\(\{/);
  assert.match(loginPage, /one-time-code/);
  assert.match(loginPage, /6-digit verification code/);
});
