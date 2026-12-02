import { useState } from "react";
import toast from "react-hot-toast";
import { Wallet, Receipt, TrendingUp, Plus, RefreshCw } from "lucide-react";
import { AdminPageShell, AdminHero, AdminStatCard, AdminStatusBadge, RevenueBreakdown } from "@/components/admin";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LoadingState } from "@/components/feedback/LoadingState";
import { EmptyState } from "@/components/feedback/EmptyState";
import { useAsync } from "@/hooks/useAsync";
import { formatNaira, formatDate } from "@/utils/format";
import {
  listCapital, createCapital, updateCapital,
  listExpenses, createExpense, updateExpense, reverseExpense, listExpenseCategories, getFinancialAnalytics,
} from "@/services/financialService";

const TABS = [
  { key: "capital", label: "Annual Capital", icon: Wallet },
  { key: "expenses", label: "Expenses", icon: Receipt },
  { key: "analytics", label: "Financial Analytics", icon: TrendingUp },
];

const SUGGESTED = ["salaries_and_wages", "infrastructure_and_hosting", "software_subscriptions", "marketing_and_advertising", "operations", "administrative_expenses", "maintenance", "bank_charges", "other_expenses"];

export function FinancialManagement() {
  const [tab, setTab] = useState("capital");
  const [year, setYear] = useState(new Date().getFullYear());
  const [capitalForm, setCapitalForm] = useState({ financialYear: String(year), capitalType: "annual_opening", amount: "", description: "", notes: "", transactionDate: new Date().toISOString().slice(0, 10), reference: "" });
  const [expenseForm, setExpenseForm] = useState({ title: "", category: SUGGESTED[0], amount: "", expenseDate: new Date().toISOString().slice(0, 10), paymentMethod: "bank_transfer", description: "", reference: "", receipt: "", financialYear: String(year) });
  const [saving, setSaving] = useState(false);
  const [analyticsType, setAnalyticsType] = useState("analytics");
  const [revenuePeriod, setRevenuePeriod] = useState("monthly");
  const [revenueSource, setRevenueSource] = useState("all");

  const capital = useAsync(() => listCapital({ financialYear: String(year) }), [year]);
  const expenses = useAsync(() => listExpenses({ financialYear: String(year), page: 1, limit: 100 }), [year]);
  const categories = useAsync(() => listExpenseCategories(), []);
  const analytics = useAsync(() => getFinancialAnalytics({ type: analyticsType, financialYear: String(year), period: revenuePeriod, source: revenueSource === "all" ? undefined : revenueSource }), [analyticsType, year, revenuePeriod, revenueSource]);

  async function submitCapital(e) { e.preventDefault(); setSaving(true); try { await createCapital({ ...capitalForm, amount: Number(capitalForm.amount), financialYear: capitalForm.financialYear || String(year) }); toast.success("Capital record saved."); setCapitalForm((f) => ({ ...f, amount: "", description: "", notes: "", reference: "" })); await capital.refetch(); } catch (err) { toast.error(err?.data?.message || err.message || "Failed to save capital"); } finally { setSaving(false); } }
  async function editCapital(id, patch) { try { await updateCapital(id, patch); toast.success("Capital updated."); await capital.refetch(); } catch (err) { toast.error(err?.data?.message || err.message || "Update failed"); } }
  async function submitExpense(e) { e.preventDefault(); setSaving(true); try { await createExpense({ ...expenseForm, amount: Number(expenseForm.amount), reference: expenseForm.reference || `EXP-${Date.now()}` }); toast.success("Expense saved."); setExpenseForm((f) => ({ ...f, title: "", amount: "", description: "", reference: "", receipt: "" })); await expenses.refetch(); } catch (err) { toast.error(err?.data?.message || err.message || "Failed to save expense"); } finally { setSaving(false); } }
  async function editExpense(id, patch) { try { await updateExpense(id, patch); toast.success("Expense updated."); await expenses.refetch(); } catch (err) { toast.error(err?.data?.message || err.message || "Update failed"); } }
  async function reverseExp(id) { const reason = window.prompt("Reversal reason (min 3 chars)"); if (!reason || reason.trim().length < 3) return; try { await reverseExpense(id, reason); toast.success("Expense reversed."); await expenses.refetch(); } catch (err) { toast.error(err?.data?.message || err.message || "Reverse failed"); } }

  const capitalRecords = capital.data?.records || [];
  const capitalPosition = capital.data?.position || {};
  const expenseRows = expenses.data?.expenses || [];
  const categoryOptions = categories.data?.categories || SUGGESTED;
  const a = analytics.data?.data || analytics.data?.revenue || {};

  return (
    <AdminPageShell>
      <AdminHero icon={Wallet} eyebrow="Financial Management" title="Capital, Expenses & Analytics" description="Record real capital and expenses. Revenue = Loan Interest + SocketMinutes. Capital is balance-sheet; expenses are not revenue." actions={<Button variant="outline" size="sm" icon={RefreshCw} onClick={() => { capital.refetch(); expenses.refetch(); analytics.refetch(); }} className="rounded-xl border-white/25 bg-white/10 text-white hover:bg-white/20">Refresh</Button>} />

      <Card className="rounded-2xl border border-[#bdc8f3]/40 bg-white p-3.5 shadow-sm sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">{TABS.map((t) => <button key={t.key} type="button" onClick={() => setTab(t.key)} className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${tab === t.key ? "bg-[#131e49] text-white" : "bg-[#dee3f9]/35 text-[#32417B]"}`}>{t.label}</button>)}</div>
          <label className="flex items-center gap-2 text-xs font-bold">Financial year <input type="number" className="h-9 w-24 rounded-xl border border-[#bdc8f3]/40 px-2" value={year} onChange={(e) => setYear(Number(e.target.value))} /></label>
        </div>
      </Card>

      {tab === "capital" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.2fr]">
          <Card className="rounded-2xl border border-[#bdc8f3]/40 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#090f24]">Add capital movement</h3>
            <form onSubmit={submitCapital} className="mt-3 space-y-3">
              <Input label="Financial year" value={capitalForm.financialYear} onChange={(e) => setCapitalForm((f) => ({ ...f, financialYear: e.target.value }))} placeholder="2026" />
              <label className="block text-sm font-medium text-text-secondary">Capital type<select className="mt-1 h-12 w-full rounded-control border border-border bg-card px-4" value={capitalForm.capitalType} onChange={(e) => setCapitalForm((f) => ({ ...f, capitalType: e.target.value }))}><option value="annual_opening">Opening capital</option><option value="capital_injection">Additional capital injection</option><option value="capital_withdrawal">Capital withdrawal</option></select></label>
              <Input label="Amount" type="number" min="0.01" step="0.01" value={capitalForm.amount} onChange={(e) => setCapitalForm((f) => ({ ...f, amount: e.target.value }))} placeholder="0.00" />
              <Input label="Date of entry" type="date" value={capitalForm.transactionDate} onChange={(e) => setCapitalForm((f) => ({ ...f, transactionDate: e.target.value }))} />
              <Input label="Description" value={capitalForm.description} onChange={(e) => setCapitalForm((f) => ({ ...f, description: e.target.value }))} />
              <Input label="Notes" value={capitalForm.notes} onChange={(e) => setCapitalForm((f) => ({ ...f, notes: e.target.value }))} />
              <Input label="Reference" value={capitalForm.reference} onChange={(e) => setCapitalForm((f) => ({ ...f, reference: e.target.value }))} />
              <Button type="submit" fullWidth icon={Plus} isLoading={saving} className="rounded-xl bg-[#131e49]">Save capital</Button>
            </form>
          </Card>
          <Card className="rounded-2xl border border-[#bdc8f3]/40 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#090f24]">Capital position</h3>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4"><AdminStatCard icon={Wallet} label="Opening" value={formatNaira(capitalPosition.openingCapital || 0)} /><AdminStatCard icon={Plus} label="Injections" value={formatNaira(capitalPosition.additionalCapitalInjections || 0)} /><AdminStatCard icon={Receipt} label="Withdrawals" value={formatNaira(capitalPosition.capitalWithdrawals || 0)} /><AdminStatCard icon={Wallet} label="Total available" value={formatNaira(capitalPosition.totalAvailableCapital || 0)} tone="success" /></div>
            {capital.isLoading ? <LoadingState rows={3} /> : capitalRecords.length === 0 ? <EmptyState title="No capital records" /> : <div className="mt-4 max-h-96 space-y-2 overflow-y-auto">{capitalRecords.map((c) => <div key={c._id} className="flex items-center justify-between rounded-xl border border-[#dee3f9] p-3 text-xs"><div><p className="font-bold text-[#090f24]">{c.capitalType || c.source}</p><p className="text-text-secondary">{c.description || c.notes || "—"} · {formatDate(c.transactionDate || c.createdAt, "MMM dd, yyyy")}</p></div><div className="flex items-center gap-2"><p className="font-extrabold">{formatNaira(c.amount || 0)}</p><Button size="sm" variant="outline" onClick={() => { const amount = window.prompt("New amount", String(Math.abs(c.amount || 0))); if (amount != null) editCapital(c._id, { amount: Number(amount) }); }}>Edit</Button></div></div>)}</div>}
          </Card>
        </div>
      ) : null}

      {tab === "expenses" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.3fr]">
          <Card className="rounded-2xl border border-[#bdc8f3]/40 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#090f24]">Record expense</h3>
            <form onSubmit={submitExpense} className="mt-3 space-y-3">
              <Input label="Expense name" value={expenseForm.title} onChange={(e) => setExpenseForm((f) => ({ ...f, title: e.target.value }))} required />
              <label className="block text-sm font-medium text-text-secondary">Category<input list="exp-cats" className="mt-1 h-12 w-full rounded-control border border-border bg-card px-4" value={expenseForm.category} onChange={(e) => setExpenseForm((f) => ({ ...f, category: e.target.value }))} required /><datalist id="exp-cats">{categoryOptions.map((c) => <option key={c} value={c} />)}</datalist></label>
              <Input label="Amount" type="number" min="0.01" step="0.01" value={expenseForm.amount} onChange={(e) => setExpenseForm((f) => ({ ...f, amount: e.target.value }))} required />
              <Input label="Transaction date" type="date" value={expenseForm.expenseDate} onChange={(e) => setExpenseForm((f) => ({ ...f, expenseDate: e.target.value }))} />
              <Input label="Payment method" value={expenseForm.paymentMethod} onChange={(e) => setExpenseForm((f) => ({ ...f, paymentMethod: e.target.value }))} />
              <Input label="Description" value={expenseForm.description} onChange={(e) => setExpenseForm((f) => ({ ...f, description: e.target.value }))} />
              <Input label="Supporting reference / receipt" value={expenseForm.receipt} onChange={(e) => setExpenseForm((f) => ({ ...f, receipt: e.target.value }))} />
              <Input label="Reference" value={expenseForm.reference} onChange={(e) => setExpenseForm((f) => ({ ...f, reference: e.target.value }))} />
              <Input label="Financial year" value={expenseForm.financialYear} onChange={(e) => setExpenseForm((f) => ({ ...f, financialYear: e.target.value }))} />
              <Button type="submit" fullWidth icon={Plus} isLoading={saving} className="rounded-xl bg-[#131e49]">Save expense</Button>
            </form>
          </Card>
          <Card className="rounded-2xl border border-[#bdc8f3]/40 bg-white p-5 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-extrabold text-[#090f24]">Expense records</h3>
            {expenses.isLoading ? <LoadingState rows={3} /> : expenseRows.length === 0 ? <EmptyState title="No expenses" /> : <table className="mt-3 min-w-full text-left text-xs"><thead className="text-[11px] uppercase text-text-secondary"><tr><th className="px-2 py-2">Name</th><th className="px-2 py-2">Category</th><th className="px-2 py-2">Date</th><th className="px-2 py-2">Amount</th><th className="px-2 py-2">Status</th><th className="px-2 py-2">Actions</th></tr></thead><tbody className="divide-y divide-[#dee3f9]">{expenseRows.map((x) => <tr key={x._id}><td className="px-2 py-2 font-semibold">{x.title}</td><td className="px-2 py-2">{x.category}</td><td className="px-2 py-2">{formatDate(x.expenseDate, "MMM dd, yyyy")}</td><td className="px-2 py-2 font-extrabold">{formatNaira(x.amount || 0)}</td><td className="px-2 py-2"><AdminStatusBadge status={x.status} /></td><td className="px-2 py-2"><Button size="sm" variant="outline" onClick={() => { const amount = window.prompt("New amount", String(x.amount)); if (amount != null) editExpense(x._id, { amount: Number(amount) }); }}>Edit</Button>{x.status === "active" ? <Button size="sm" variant="danger" onClick={() => reverseExp(x._id)}>Reverse</Button> : null}</td></tr>)}</tbody></table>}
          </Card>
        </div>
      ) : null}

      {tab === "analytics" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">{[["analytics", "Analytics"], ["profit-loss", "P&L"], ["balance-sheet", "Balance Sheet"], ["cash-flow", "Cash Flow"]].map(([k, l]) => <button key={k} type="button" onClick={() => setAnalyticsType(k)} className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${analyticsType === k ? "bg-[#131e49] text-white" : "bg-[#dee3f9]/35 text-[#32417B]"}`}>{l}</button>)}</div>
          {analytics.isLoading ? <LoadingState rows={4} /> : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><AdminStatCard icon={TrendingUp} label="Total Revenue" value={formatNaira(a.totalRevenue || 0)} /><AdminStatCard icon={Receipt} label="Total Expenses" value={formatNaira(a.totalExpenses || 0)} /><AdminStatCard icon={Wallet} label="Net Profit / Loss" value={formatNaira(a.netProfit || 0)} tone={a.netProfit >= 0 ? "success" : "warning"} /><AdminStatCard icon={TrendingUp} label="Profit Margin" value={`${Number(a.profitMargin || 0)}%`} /></div>
              <Card className="rounded-2xl border border-[#bdc8f3]/40 bg-white p-5 shadow-sm"><h3 className="text-sm font-extrabold text-[#090f24]">Insights</h3><ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-text-secondary">{(a.insights || []).map((i) => <li key={i}>{i}</li>)}</ul><pre className="mt-4 max-h-96 overflow-auto rounded-xl bg-[#f8faff] p-3 text-xs text-[#090f24]">{JSON.stringify(analytics.data?.data ?? a, null, 2)}</pre></Card>
            </>
          )}
        </div>
      ) : null}
    </AdminPageShell>
  );
}

export default FinancialManagement;