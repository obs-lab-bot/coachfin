import { Transaction, BudgetLimit } from '../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, AreaChart, Area } from 'recharts';

interface SpendingChartsProps {
  transactions: Transaction[];
  budgets: BudgetLimit[];
}

export default function SpendingCharts({ transactions, budgets }: SpendingChartsProps) {
  // Aggregate data by category
  const categoryTotals: { [key: string]: number } = {};
  transactions.forEach((tx) => {
    categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
  });

  const categoryChartData = Object.keys(categoryTotals).map((cat) => ({
    name: cat,
    value: parseFloat(categoryTotals[cat].toFixed(2)),
  })).sort((a, b) => b.value - a.value);

  // Group by date for weekly/daily history (last 14 days)
  const last14DaysMap: { [key: string]: number } = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    last14DaysMap[dateStr] = 0;
  }

  transactions.forEach((tx) => {
    if (last14DaysMap[tx.date] !== undefined) {
      last14DaysMap[tx.date] += tx.amount;
    }
  });

  const trendChartData = Object.keys(last14DaysMap).map((date) => {
    const [_, month, day] = date.split('-');
    return {
      dateLabel: `${month}/${day}`,
      amount: parseFloat(last14DaysMap[date].toFixed(2)),
    };
  });

  // Calculate budget limit comparisons
  const budgetComparisonData = budgets.map((b) => {
    const spentObj = categoryChartData.find((c) => c.name === b.category);
    const spent = spentObj ? spentObj.value : 0;
    const ratio = b.limit > 0 ? (spent / b.limit) * 100 : 0;
    return {
      name: b.category,
      limit: b.limit,
      spent: spent,
      percent: parseFloat(ratio.toFixed(1)),
    };
  }).sort((a, b) => b.spent - a.spent).filter(b => b.spent > 0 || b.limit > 0);

  // Beautiful modern palette
  const COLORS = [
    '#38bdf8', // Sky
    '#34d399', // Emerald
    '#fbbf24', // Amber
    '#f87171', // Red
    '#a78bfa', // Purple
    '#fb7185', // Rose
    '#67e8f9', // Cyan
    '#f472b6', // Pink
    '#cbd5e1'  // Slate
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart 1: Categorical Bar Distribution */}
      <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-6 shadow-sm backdrop-blur-sm">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Categorical Expense Distribution</h3>
            <p className="text-xs text-slate-400">Total volume of spending across specific departments</p>
          </div>
        </div>
        
        {categoryChartData.length === 0 ? (
          <div className="h-[260px] flex flex-col justify-center items-center text-slate-500 text-sm">
            No transactions found to draw distribution layout maps
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} layout="vertical" margin={{ left: 10, right: 30, top: 10, bottom: 10 }}>
                <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} width={120} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }}
                  labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                  formatter={(val: number) => [`$${val}`, 'Spent']}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={16}>
                  {categoryChartData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Chart 2: Daily/Weekly Activity Burn Area */}
      <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-6 shadow-sm backdrop-blur-sm">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Timeline Expense Speed</h3>
            <p className="text-xs text-slate-400">Chronological daily burning totals over the last 14 days</p>
          </div>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendChartData} margin={{ left: -10, right: 10, top: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSpent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="dateLabel" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px' }}
                labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                formatter={(val: number) => [`$${val}`, 'Total Spend']}
              />
              <Area type="monotone" dataKey="amount" stroke="#38bdf8" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSpent)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grid Item 3: Budget Overdrive Limits */}
      <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-6 shadow-sm backdrop-blur-sm lg:col-span-2">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Habit Budget Enforcer</h3>
            <p className="text-xs text-slate-400">Real-time status of your category spending against self-imposed caps</p>
          </div>
        </div>

        {budgetComparisonData.length === 0 ? (
          <div className="text-center text-slate-500 text-sm py-6">
            Declared budget channels will populate when tracking categories
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {budgetComparisonData.map((b, i) => {
              const isOver = b.spent > b.limit;
              const ratioPercent = Math.min(b.percent, 100);
              
              return (
                <div key={b.name} className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-semibold text-slate-200 flex items-center">
                      <span className="w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                      {b.name}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      ${b.spent.toFixed(0)} <span className="text-slate-600">/</span> ${b.limit.toFixed(0)} ({b.percent}%)
                    </span>
                  </div>
                  
                  <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${isOver ? 'bg-rose-500' : 'bg-sky-400'}`}
                      style={{ width: `${ratioPercent}%` }}
                    />
                  </div>
                  
                  {isOver && (
                    <div className="text-[11px] font-medium text-rose-400 mt-1 flex items-center gap-1">
                      ⚠️ Over-limit by ${(b.spent - b.limit).toFixed(2)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
