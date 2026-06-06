import { Transaction, BudgetLimit } from '../types';
import { DollarSign, Wallet, RefreshCw, Download, Layers, Sparkles, CheckCircle, Trash2, ShieldAlert } from 'lucide-react';

interface DashboardProps {
  transactions: Transaction[];
  budgets: BudgetLimit[];
  activeChallengesCount: number;
  unreadEmailsCount: number;
  onResetDatabase: () => void;
  onDeleteTransaction: (id: string) => void;
  onChangeBudgetLimit: (category: string, limit: number) => void;
}

export default function Dashboard({
  transactions,
  budgets,
  activeChallengesCount,
  unreadEmailsCount,
  onResetDatabase,
  onDeleteTransaction,
  onChangeBudgetLimit
}: DashboardProps) {
  
  // Computations
  const totalSpent = transactions.reduce((sum, tx) => sum + tx.amount, 0);
  
  // Calculate top spending category
  const categorySpentMap: { [key: string]: number } = {};
  transactions.forEach(t => {
    categorySpentMap[t.category] = (categorySpentMap[t.category] || 0) + t.amount;
  });

  let topCategory = "None";
  let maxSpent = 0;
  Object.keys(categorySpentMap).forEach(cat => {
    if (categorySpentMap[cat] > maxSpent) {
      maxSpent = categorySpentMap[cat];
      topCategory = cat;
    }
  });

  // Calculate budget stress breaches
  const breachedBudgets = budgets.filter(b => {
    const spentVal = categorySpentMap[b.category] || 0;
    return spentVal > b.limit;
  });

  // Client-side CSV Exporter tool
  const exportToCSV = () => {
    const headers = ['ID', 'Date', 'Merchant', 'Category', 'Amount', 'Source', 'AI Confidence', 'AI Reasoning'];
    const rows = transactions.map(t => [
      t.id,
      t.date,
      `"${t.merchant.replace(/"/g, '""')}"`,
      t.category,
      t.amount.toFixed(2),
      t.source,
      `${t.aiConfidence}%`,
      `"${(t.aiReasoning || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Habits_Financial_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      
      {/* High-Contrast KPIs Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        
        {/* KPI 1: Monthly Total Spent */}
        <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-5 shadow-sm backdrop-blur-sm relative overflow-hidden">
          <div className="absolute right-0 top-0 p-4 opacity-5 text-indigo-400">
            <DollarSign className="w-16 h-16" />
          </div>
          <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1">Maturity Burn Totals</p>
          <h2 className="text-2xl font-bold text-white tracking-tight">${totalSpent.toLocaleString([], { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
          <p className="text-xs text-indigo-400 mt-2 font-medium flex items-center gap-1">
            🟢 Active tracking period spans 30 days
          </p>
        </div>

        {/* KPI 2: Active Challenge Badges */}
        <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-5 shadow-sm backdrop-blur-sm relative overflow-hidden">
          <div className="absolute right-0 top-0 p-4 opacity-5 text-amber-400">
            <Wallet className="w-16 h-16" />
          </div>
          <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1">Interactive Challenges</p>
          <h2 className="text-2xl font-bold text-amber-400 tracking-tight">{activeChallengesCount} Implemented</h2>
          <p className="text-xs text-slate-400 mt-2 font-medium">
            🎯 Behavioral exercises currently active
          </p>
        </div>

        {/* KPI 3: Linked Workspace inbox mails unread */}
        <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-5 shadow-sm backdrop-blur-sm relative overflow-hidden">
          <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1">Gmail Receipts Simulator</p>
          <h2 className={`text-2xl font-bold tracking-tight ${unreadEmailsCount > 0 ? 'text-sky-400' : 'text-slate-400'}`}>
            {unreadEmailsCount} Inbound
          </h2>
          <p className="text-xs text-slate-400 mt-2 font-medium">
            📧 Unprocessed receipts waiting for scan
          </p>
        </div>

        {/* KPI 4: Top Category Spent */}
        <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-5 shadow-sm backdrop-blur-sm relative overflow-hidden">
          <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1">Highest Spiced sector</p>
          <h2 className="text-lg font-bold text-rose-400 tracking-tight truncate mt-1">
            {topCategory}
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 font-medium font-mono">
            ${(maxSpent).toFixed(2)} accumulated spent
          </p>
        </div>

      </div>

      {/* Dynamic Alerts if budget limit breached */}
      {breachedBudgets.length > 0 && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-start gap-3 text-rose-300">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="text-xs leading-normal">
            <span className="font-bold block uppercase text-rose-450 tracking-wider mb-1">⚠️ BUDGET BREACH WARNING: Over-limits detected</span>
            You are currently exceeding budgets configured in structural sectors: 
            <strong className="text-white ml-1">
              {breachedBudgets.map(b => `${b.category} (Over by $${(b.spent - b.limit).toFixed(0)})`).join(', ')}
            </strong>. 
            Initiate a chat session with Coach Fin to retrieve remediation recommendations.
          </div>
        </div>
      )}

      {/* Main transactions overview table panel with toolbar */}
      <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-6 shadow-sm backdrop-blur-sm">
        
        {/* Toolbar panel */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Consolidated Ledger</h3>
            <p className="text-xs text-slate-400">Comprehensive real-time ledger statement and ledger tools</p>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button 
              onClick={exportToCSV}
              className="flex-1 sm:flex-initial text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button 
              onClick={onResetDatabase}
              className="flex-1 sm:flex-initial text-xs font-bold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 px-3.5 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> Reset Initial Demo
            </button>
          </div>
        </div>

        {/* Ledger Table body with interactive controls */}
        {transactions.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-sm">
            Budget sheets are currently clear. Use the Sync hub panel to upload, paste, or scan receipts.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono text-[10px] uppercase font-bold">
                  <th className="pb-3 text-slate-400 font-bold">Date</th>
                  <th className="pb-3 text-slate-400 font-bold">Merchant Description</th>
                  <th className="pb-3 text-slate-400 font-bold">Inflow Category</th>
                  <th className="pb-3 text-slate-400 font-bold text-right">Raw Amount</th>
                  <th className="pb-3 text-slate-400 font-bold text-center">AI Check</th>
                  <th className="pb-3 text-slate-400 font-bold text-center">Injest Source</th>
                  <th className="pb-3 text-slate-400 font-bold text-right">Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-900/20 group">
                    <td className="py-3 font-mono text-slate-400">{tx.date}</td>
                    
                    <td className="py-3 font-semibold text-white tracking-wide max-w-[200px] truncate" title={tx.merchant}>
                      {tx.merchant}
                    </td>
                    
                    <td className="py-3">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#1e293b] border border-indigo-500/30 text-indigo-400">
                        {tx.category}
                      </span>
                    </td>
                    
                    <td className="py-3 text-right font-mono font-bold text-slate-100">${tx.amount.toFixed(2)}</td>
                    
                    <td className="py-3 text-center">
                      <div className="inline-flex items-center gap-1 font-mono text-[11px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-amber-400" title={tx.aiReasoning}>
                        👁️ {tx.aiConfidence}%
                      </div>
                    </td>

                    <td className="py-3 text-center">
                      <span className="text-[10px] text-slate-400 font-mono">
                        {tx.sourceDetail || tx.source}
                      </span>
                    </td>

                    <td className="py-3 text-right">
                      <button
                        onClick={() => onDeleteTransaction(tx.id)}
                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 p-1 rounded transition-all cursor-pointer font-semibold uppercase text-[10px] tracking-wider"
                      >
                        Delete
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* Section 4: Set Category Limits Forms */}
      <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-6 shadow-sm backdrop-blur-sm">
        <h3 className="text-base font-bold text-white mb-2">Category Allocator Caps</h3>
        <p className="text-xs text-slate-400 mb-5">Manually control custom alert thresholds for each spending department</p>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map((bl) => (
            <div key={bl.category} className="p-3 bg-slate-900/40 border border-slate-800 rounded-xl flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">{bl.category}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">$</span>
                <input
                  type="number"
                  value={bl.limit}
                  onChange={(e) => onChangeBudgetLimit(bl.category, parseFloat(e.target.value) || 0)}
                  className="w-20 px-2 py-1 text-xs text-right bg-slate-950 border border-slate-700 rounded text-slate-200 outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
