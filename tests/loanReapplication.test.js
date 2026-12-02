import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("LoanApply restores in-flight applications but not finished ones", () => {
  const src = read("src/pages/user/LoanApply.jsx");
  // The status list used for UI restore must include waiting_guarantor —
  // narrowing it to active/pending_review used to kick freshly submitted
  // applications back to step 0.
  assert.match(src, /const LIVE_APPLICATION_STATUSES = \[[\s\S]*?"waiting_guarantor"[\s\S]*?"pending_review"[\s\S]*?"active"/);
  assert.match(src, /const isLiveApplication = LIVE_APPLICATION_STATUSES\.includes\(status\)/);
});

test("LoanApply clears a stale submitted draft when no live loan exists", () => {
  const src = read("src/pages/user/LoanApply.jsx");
  assert.match(src, /if \(loadingActiveLoan\) return;/);
  assert.match(src, /const hasSubmittedState =\s*step === 4 \|\| Boolean\(applicationLoanId\) \|\| Boolean\(submittedLoanData\)/);
  assert.match(src, /if \(!justSubmitted && hasSubmittedState\) \{[\s\S]*?deleteUserDraft\(\)/);
  assert.match(src, /setStep\(0\);[\s\S]*?reset\(\{/);
});

test("LoanApply uses server drafts only — no localStorage draft cache", () => {
  const src = read("src/pages/user/LoanApply.jsx");
  assert.ok(!/localStorage\.(getItem|setItem|removeItem)/.test(src));
  assert.ok(!src.includes("draftKey"));
  assert.match(src, /if \(!restoredDraft\.current \|\| loadingActiveLoan\) return undefined;/);
  assert.match(src, /loanId: applicationLoanId \|\| null,/);
  assert.match(src, /applyDraft\(serverDraft\?\.data \|\| null\)/);
});

test("LoanApply does not wipe a just-submitted in-flight application", () => {
  const src = read("src/pages/user/LoanApply.jsx");
  assert.match(src, /const justSubmitted =\s*submittedLoanData &&\s*LIVE_APPLICATION_STATUSES\.includes/);
  assert.match(src, /setSubmittedLoanData\(submittedLoan\);[\s\S]*?refetchExistingLoan\(\);/);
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
