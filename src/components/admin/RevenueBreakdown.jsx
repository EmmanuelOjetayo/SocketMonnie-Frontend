import { TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { AdminStatCard } from "./AdminStatCard";
import { formatNaira } from "@/utils/format";

export function RevenueBreakdown({ revenue = {}, period = "monthly", onPeriodChange, onSourceChange }) {
  const total = Number(revenue.totalRevenue || 0);
  const loan = Number(revenue.loanInterestRevenue || 0);
  const minutes = Number(revenue.socketMinutesRevenue || 0);
  const trends = Array.isArray(revenue.trends) ? revenue.trends : revenue.monthlyRevenue || [];
  return (
    <Card className="rounded-2xl border border-[#bdc8f3]/40 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h3 className="text-sm font-extrabold text-[#090f24]">Revenue breakdown</h3><p className="mt-1 text-xs text-text-secondary">Total Revenue = Loan Interest Revenue + SocketMinutes Revenue. Loan principal excluded.</p></div>
        <div className="flex flex-wrap gap-2">
          <select className="h-9 rounded-xl border border-[#bdc8f3]/40 bg-white px-2 text-xs font-bold" value={period} onChange={(e) => onPeriodChange?.(e.target.value)}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select>
          <select className="h-9 rounded-xl border border-[#bdc8f3]/40 bg-white px-2 text-xs font-bold" defaultValue="all" onChange={(e) => onSourceChange?.(e.target.value)}><option value="all">All sources</option><option value="loan_interest">Loan interest</option><option value="socket_minutes">SocketMinutes</option></select>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard icon={TrendingUp} label="Total Revenue" value={formatNaira(total)} tone="success" />
        <AdminStatCard icon={TrendingUp} label="Loan Interest Revenue" value={formatNaira(loan)} tone="brand" trend={`${Number(revenue.loanInterestPercentage || 0)}%`} />
        <AdminStatCard icon={TrendingUp} label="SocketMinutes Revenue" value={formatNaira(minutes)} tone="brand" trend={`${Number(revenue.socketMinutesPercentage || 0)}%`} />
        <AdminStatCard icon={TrendingUp} label="Revenue Growth" value={`${Number(revenue.revenueGrowthRate || 0)}%`} trend={revenue.revenueGrowthAmount != null ? formatNaira(revenue.revenueGrowthAmount) : undefined} tone={revenue.revenueGrowthRate < 0 ? "warning" : "success"} />
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-xs"><thead className="bg-[#dee3f9]/20 text-[11px] font-bold uppercase tracking-wider text-text-secondary"><tr><th className="px-3 py-2">Period</th><th className="px-3 py-2">Loan Interest</th><th className="px-3 py-2">SocketMinutes</th><th className="px-3 py-2">Total</th></tr></thead><tbody className="divide-y divide-[#dee3f9]">{trends.length ? trends.map((t) => <tr key={t.period}><td className="px-3 py-2 font-semibold">{t.period}</td><td className="px-3 py-2">{formatNaira(t.loanInterestRevenue || 0)}</td><td className="px-3 py-2">{formatNaira(t.socketMinutesRevenue || 0)}</td><td className="px-3 py-2 font-extrabold">{formatNaira(t.totalRevenue || 0)}</td></tr>) : <tr><td colSpan={4} className="px-3 py-4 text-text-secondary">No revenue in selected range.</td></tr>}</tbody></table>
      </div>
    </Card>
  );
}
