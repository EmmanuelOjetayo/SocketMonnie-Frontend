import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("loan eligibility frontend falls back to a 3-month requirement, not 6 months", () => {
  const eligibilityCard = read("../src/components/loan/LoanEligibilityCard.jsx");
  assert.match(eligibilityCard, /monthsCount >= \(minMonths \?\? 3\)/);
  assert.match(eligibilityCard, /\{monthsCount \?\? 0\} \/ \{minMonths \?\? 3\} mos/);
  assert.doesNotMatch(eligibilityCard, /minMonths \?\? 6/);

  const savings = read("../src/pages/user/Savings.jsx");
  assert.match(savings, /eligibility\?\.minMonths \?\? 3/);
  assert.doesNotMatch(savings, /eligibility\?\.minMonths \?\? 6/);

  const adminSettings = read("../src/pages/admin/Settings.jsx");
  assert.match(adminSettings, /eligibility: \{ minSavings: 70000, minMonths: 3 \}/);
  assert.doesNotMatch(adminSettings, /eligibility: \{ minSavings: 70000, minMonths: 6 \}/);
});
