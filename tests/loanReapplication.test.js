import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("LoanApply only treats active/pending_review as blocking submitted statuses", () => {
  const src = read("src/pages/user/LoanApply.jsx");
  assert.match(src, /const submittedStatuses = \["active", "pending_review"\]/);
});

test("Loans screen blocks apply for pending_review and shows explanation", () => {
  const src = read("src/pages/user/Loans.jsx");
  assert.match(src, /hasPendingReviewLoan = loanStatus === "pending_review"/);
  assert.match(src, /hasPendingReviewLoan\)\s*\{\s*toast\.error\("Your loan application is awaiting admin review/);
  assert.match(src, /hasPendingReviewLoan \? "In Review"/);
});

test("Dashboard apply CTA uses only active/pending_review restriction", () => {
  const src = read("src/pages/user/Dashboard.jsx");
  assert.match(src, /const hasBlockingLoan = \["active", "pending_review"\]\.includes\(applicationStatus\)/);
  assert.match(src, /\}\s*else if \(!hasBlockingLoan\) \{[\s\S]*?Apply for a Loan/);
});

test("Frontend uses backend active-loan endpoint (no client-only eligibility gate)", () => {
  const loans = read("src/services/loans.js");
  assert.match(loans, /export async function getActiveLoan\(\)[\s\S]*?get\("\/loans\/active"\)/);
});
