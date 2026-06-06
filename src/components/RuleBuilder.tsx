import React, { useState } from 'react';
import { Transaction, CategoryRule } from '../types';
import { Settings, ShieldAlert, Sparkles, Filter, ChevronDown, Check, RefreshCw, Layers } from 'lucide-react';

interface RuleBuilderProps {
  transactions: Transaction[];
  rules: CategoryRule[];
  onRuleAdded: (rule: { pattern: string; targetCategory: string }) => void;
  onRuleDeleted: (id: string) => void;
  onRecategorize: (id: string, category: string) => void;
}

export default function RuleBuilder({ transactions, rules, onRuleAdded, onRuleDeleted, onRecategorize }: RuleBuilderProps) {
  const [newPattern, setNewPattern] = useState('');
  const [newCategory, setNewCategory] = useState('Food & Dining');
  const [activeFilter, setActiveFilter] = useState<'all' | 'needs_review' | 'high_conf' | 'low_conf'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const categories = [
    'Housing', 'Food & Dining', 'Transportation', 'Shopping & Retail', 
    'Subscriptions & Entertainment', 'Health & Fitness', 'Utilities', 'Travel', 'Other'
  ];

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPattern.trim()) return;
    onRuleAdded({ pattern: newPattern, targetCategory: newCategory });
    setNewPattern('');
  };

  const filteredTransactions = transactions.filter(tx => {
    if (activeFilter === 'needs_review') return tx.status === 'needs_review';
    if (activeFilter === 'high_conf') return tx.aiConfidence >= 90;
    if (activeFilter === 'low_conf') return tx.aiConfidence < 80;
    return true;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Rules Engine Controller Panel */}
      <div className="space-y-6">
        
        {/* Card 1: Add Custom Rule */}
        <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-5 shadow-sm backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">Custom Rule Trainer</h3>
          </div>
          <p className="text-xs text-slate-400 mb-4 leading-normal">
            Directly override category assignment algorithms. Define simple text criteria to force matching rules for matching merchants.
          </p>

          <form onSubmit={handleCreateRule} className="space-y-3.5">
            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-1 font-mono uppercase">Merchant matches text</label>
              <input
                type="text"
                required
                value={newPattern}
                onChange={(e) => setNewPattern(e.target.value)}
                placeholder="e.g. Costco, Uber, BlueBottle"
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-slate-200 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-1 font-mono uppercase">Auto categorize as</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-slate-200 outline-none"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full text-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 rounded-xl text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              Train Category Rule
            </button>
          </form>
        </div>

        {/* Card 2: Active Rules lists */}
        <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-5 shadow-sm backdrop-blur-sm">
          <h3 className="text-sm font-bold text-white mb-3 flex items-center justify-between">
            <span>⚙️ Active Mapping Rules ({rules.length})</span>
          </h3>

          {rules.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs">
              No custom overriding patterns trained yet. Define one above!
            </div>
          ) : (
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {rules.map((rule) => (
                <div key={rule.id} className="p-3 bg-slate-900/40 border border-slate-800 rounded-lg flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-[11px] font-mono font-bold bg-slate-800 text-slate-200 px-1.5 py-0.5 rounded border border-slate-700">
                      "{rule.pattern}"
                    </span>
                    <span className="text-slate-400 text-xs mx-1.5">➔</span>
                    <span className="text-xs font-semibold text-indigo-400">{rule.targetCategory}</span>
                  </div>
                  <button
                    onClick={() => onRuleDeleted(rule.id)}
                    className="text-[10px] uppercase font-bold text-red-400 hover:text-red-300 transition-colors ml-2 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Categorization Diagnostic logs */}
      <div className="lg:col-span-2 bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-6 shadow-sm backdrop-blur-sm overflow-hidden flex flex-col">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-1.5">
              <Sparkles className="w-5 h-5 text-amber-400" /> Categorization Expert Console
            </h3>
            <p className="text-xs text-slate-400">Review AI classification logic, probability diagnostics, and overrides</p>
          </div>
          
          <div className="flex gap-1.5 flex-wrap">
            {[
              { id: 'all', label: 'All Logs' },
              { id: 'needs_review', label: '⚠️ Review Flag' },
              { id: 'high_conf', label: '⚡ Confidence ≥ 90%' },
              { id: 'low_conf', label: '🐢 Low Conf.' }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setActiveFilter(f.id as any)}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg border cursor-pointer transition-all ${
                  activeFilter === f.id
                    ? 'bg-sky-500/10 text-sky-400 border-sky-400/40'
                    : 'bg-slate-800/40 text-slate-400 border-slate-700/80 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Diagnostic Logs scroll table */}
        <div className="space-y-3.5 max-h-[460px] overflow-y-auto pr-2">
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-sm">
              No categorized transactions match selected criteria filters.
            </div>
          ) : (
            filteredTransactions.map((tx) => {
              const expanded = expandedId === tx.id;
              
              return (
                <div 
                  key={tx.id} 
                  className={`bg-slate-900/50 rounded-xl border border-slate-800/80 transition-all ${
                    tx.status === 'needs_review' ? 'border-amber-500/20 bg-amber-500/[0.01]' : ''
                  }`}
                >
                  <div className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className="text-[11px] font-mono text-slate-400">{tx.date}</span>
                        <span className="text-[10px] bg-slate-800 text-slate-300 font-mono font-medium px-2 py-0.5 rounded border border-slate-700">
                          {tx.sourceDetail || tx.source}
                        </span>
                        {tx.status === 'needs_review' && (
                          <span className="text-[9px] bg-amber-500/10 text-amber-400 font-bold px-1.5 py-0.5 rounded-md border border-amber-500/20 flex items-center gap-0.5 select-none">
                            <ShieldAlert className="w-3 h-3 text-amber-500" /> Needs Review
                          </span>
                        )}
                      </div>
                      
                      <h4 className="text-sm font-bold text-white tracking-wide truncate">{tx.merchant}</h4>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      {/* Interactive Manual category map override selector */}
                      <div className="relative">
                        <select
                          value={tx.category}
                          onChange={(e) => onRecategorize(tx.id, e.target.value)}
                          className="px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/20 cursor-pointer outline-none transition-colors"
                        >
                          {categories.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>

                      <div className="text-right font-mono min-w-[70px]">
                        <span className="text-sm font-bold text-slate-100">${tx.amount.toFixed(2)}</span>
                      </div>

                      <button
                        onClick={() => setExpandedId(expanded ? null : tx.id)}
                        className="text-slate-500 hover:text-slate-300 p-1.5 transition-colors cursor-pointer"
                      >
                        <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Classification statistics details block */}
                  {expanded && (
                    <div className="px-4 pb-4 border-t border-slate-800/60 pt-3 bg-slate-950/40 rounded-b-xl space-y-2 text-xs">
                      <div className="flex flex-col sm:flex-row justify-between gap-y-1 p-2 bg-slate-900/60 rounded-lg">
                        <span className="text-slate-400 font-mono text-[10px]">AI MODEL PROBABILITY</span>
                        <span className={`font-mono font-bold ${
                          tx.aiConfidence >= 90 ? 'text-emerald-400' :
                          tx.aiConfidence >= 80 ? 'text-sky-300' : 'text-amber-400'
                        }`}>
                          {tx.aiConfidence}% Accuracy Score
                        </span>
                      </div>

                      <div className="p-2 sm:p-3 bg-slate-900/60 rounded-lg leading-relaxed text-slate-300">
                        <span className="text-[10px] text-slate-400 font-mono block mb-1">DECISION REASONING ENGINE LOG:</span>
                        {tx.aiReasoning || "Matches user manual ledger configuration triggers."}
                      </div>

                      <div className="flex justify-end gap-2 text-[10px]">
                        <button
                          onClick={() => {
                            onRuleAdded({ pattern: tx.merchant, targetCategory: tx.category });
                          }}
                          className="px-2.5 py-1 text-slate-400 hover:text-slate-100 border border-slate-800/80 hover:border-slate-700 rounded-md transition-all cursor-pointer font-medium"
                        >
                          📌 Lock Rules for "{tx.merchant}"
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

      </div>

    </div>
  );
}
