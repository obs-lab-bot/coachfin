import React, { useState, useEffect } from 'react';
import { Transaction, EmailMock, BudgetLimit, CategoryRule } from './types';
import Dashboard from './components/Dashboard';
import SpendingCharts from './components/SpendingCharts';
import IngestionHub from './components/IngestionHub';
import RuleBuilder from './components/RuleBuilder';
import FinanceCoach from './components/FinanceCoach';
import { initAuth, googleSignIn, logout, getAccessToken } from './lib/auth-service';
import { 
  Sparkles, 
  LayoutDashboard, 
  PiggyBank, 
  Mail, 
  Scale, 
  MessageSquare, 
  ListRestart, 
  Target, 
  HelpCircle,
  TrendingDown,
  Layers
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'sync' | 'coach' | 'rules'>('dashboard');
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<string>('guest-demo');
  
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        if (user.email) {
          setCurrentUser(user.email);
        }
      },
      () => {
        setGoogleUser(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        if (result.user.email) {
          setCurrentUser(result.user.email);
        }
      }
    } catch (err) {
      console.error("Google Sign-In failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogout = async () => {
    setIsLoading(true);
    try {
      await logout();
      setGoogleUser(null);
      setCurrentUser('guest-demo');
    } catch (err) {
      console.error("Google Logout failed:", err);
    } finally {
      setIsLoading(false);
    }
  };
  
  // App core states
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<BudgetLimit[]>([]);
  const [mockEmails, setMockEmails] = useState<EmailMock[]>([]);
  const [customRules, setCustomRules] = useState<CategoryRule[]>([]);

  // Dynamically wrap fetch to attach account context Headers
  const customFetch = (url: string, options: RequestInit = {}) => {
    const headers = {
      ...(options.headers || {}),
      'x-user-id': currentUser,
    };
    return fetch(url, { ...options, headers });
  };
  
  // Gamified active challenges
  const [activeChallenges, setActiveChallenges] = useState<Array<{
    title: string;
    description: string;
    savingsPotential: number;
    category: string;
  }>>([
    {
      title: "Weekend Delivery Lockdown",
      description: "Prepare and plate delicious meals at home this weekend instead of using expensive food delivery apps.",
      savingsPotential: 45,
      category: "Food & Dining"
    }
  ]);
  
  const [completedChallengesCount, setCompletedChallengesCount] = useState(2);
  const [geminiOnline, setGeminiOnline] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Synchronize state from API endpoints
  const fetchAllData = async () => {
    try {
      // 1. Health Status
      const healthRes = await customFetch('/api/health');
      if (healthRes.ok) {
        const health = await healthRes.json();
        setGeminiOnline(health.geminiOnline);
      }

      // 2. Clear & Fetch Transactions list
      const txRes = await customFetch('/api/transactions');
      if (txRes.ok) {
        const txs = await txRes.json();
        setTransactions(txs);
      }

      // 3. Fetch Budgets Limit allocations
      const bRes = await customFetch('/api/budgets');
      if (bRes.ok) {
        const bs = await bRes.json();
        setBudgets(bs);
      }

      // 4. Fetch Emails Index
      const emailRes = await customFetch('/api/mock-emails');
      if (emailRes.ok) {
        const ems = await emailRes.json();
        setMockEmails(ems);
      }

      // 5. Fetch Override category Rules list
      const rulesRes = await customFetch('/api/rules');
      if (rulesRes.ok) {
        const rs = await rulesRes.json();
        setCustomRules(rs);
      }

    } catch (err) {
      console.error("API Fetch initialization error: ", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [currentUser]);

  // Action handlers passed downstream for synchronized React workflow
  const handleTransactionAdded = (tx: Transaction) => {
    setTransactions(prev => [tx, ...prev]);
    // Force immediate recalculation of budgets
    fetchBudgetsOnly();
  };

  const fetchBudgetsOnly = async () => {
    const bRes = await customFetch('/api/budgets');
    if (bRes.ok) {
      const bs = await bRes.json();
      setBudgets(bs);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
    // Simulate deleting on server
    setTimeout(() => {
      fetchBudgetsOnly();
    }, 150);
  };

  const handleResetDatabase = async () => {
    setIsLoading(true);
    try {
      const res = await customFetch('/api/transactions/reset', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions);
        
        // Refresh emails
        const emailRes = await customFetch('/api/mock-emails');
        if (emailRes.ok) {
          const ems = await emailRes.json();
          setMockEmails(ems);
        }
        
        fetchBudgetsOnly();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddCustomRule = async (rule: { pattern: string; targetCategory: string }) => {
    try {
      const res = await customFetch('/api/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rule)
      });
      if (res.ok) {
        const data = await res.json();
        setCustomRules(data.rules);
        
        // Re-fetch transactions because they are proactively reclassified on server rules update
        const txRes = await customFetch('/api/transactions');
        if (txRes.ok) {
          const txs = await txRes.json();
          setTransactions(txs);
        }
        fetchBudgetsOnly();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCustomRule = async (id: string) => {
    try {
      const res = await customFetch(`/api/rules/${id}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setCustomRules(data.rules);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRecategorizeTransaction = async (id: string, category: string) => {
    try {
      const res = await customFetch('/api/transactions/recategorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, category })
      });
      if (res.ok) {
        // Update local client states instantly
        setTransactions(prev => prev.map(t => t.id === id ? {
          ...t,
          category,
          status: 'categorized',
          aiConfidence: 100,
          aiReasoning: 'Overridden custom category.'
        } : t));
        fetchBudgetsOnly();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChallengeAccepted = (challenge: { title: string; description: string; savingsPotential: number; category: string }) => {
    // Add to active challenges array
    if (!activeChallenges.some(c => c.title === challenge.title)) {
      setActiveChallenges(prev => [challenge, ...prev]);
    }
  };

  const handleCompleteChallenge = (title: string) => {
    setActiveChallenges(prev => prev.filter(c => c.title !== title));
    setCompletedChallengesCount(prev => prev + 1);
  };

  const handleChangeBudgetLimit = async (category: string, limit: number) => {
    try {
      const res = await customFetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, limit })
      });
      if (res.ok) {
        const data = await res.json();
        setBudgets(data.budgets);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const unreadEmailsCount = mockEmails.filter(e => e.status === 'unread').length;

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col font-sans transition-all">
      
      {/* 1. Header Toolbar */}
      <header className="sticky top-0 z-50 bg-[#0f172a]/95 border-b border-[#334155]/60 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo Name */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <PiggyBank className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white leading-tight">Coach Fin</h1>
              <p className="text-[10px] text-indigo-400 font-mono tracking-widest uppercase">Finance Habit Optimizer</p>
            </div>
          </div>

          {/* Core system status alerts */}
          <div className="flex items-center gap-3">

            {/* Account Isolation Switcher & Google Sync Status */}
            {googleUser ? (
              <div className="flex items-center gap-2 bg-indigo-950/80 border border-indigo-500/30 rounded-lg px-3 py-1 text-xs">
                {googleUser.photoURL ? (
                  <img 
                    src={googleUser.photoURL} 
                    alt={googleUser.displayName || "Google User"} 
                    className="w-4 h-4 rounded-full"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-4 h-4 rounded-full bg-indigo-600 flex items-center justify-center text-[8px] font-bold text-white">G</span>
                )}
                <span className="font-mono text-white max-w-[120px] truncate font-bold">{googleUser.email}</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded font-mono font-bold uppercase shrink-0">GMail Synced 🔌</span>
                <button 
                  onClick={handleGoogleLogout}
                  className="text-[10px] text-red-400 hover:text-red-300 font-bold font-mono uppercase bg-red-500/10 border border-red-500/20 rounded px-1.5 py-0.5 cursor-pointer ml-1 transition-colors shrink-0"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-1">
                <span className="text-[9px] font-mono text-indigo-400 font-bold uppercase tracking-wider">Profile:</span>
                <select 
                  value={currentUser} 
                  onChange={(e) => {
                    setCurrentUser(e.target.value as any);
                    setIsLoading(true);
                  }}
                  className="bg-transparent text-xs text-white font-bold font-mono border-none outline-none cursor-pointer focus:ring-1 focus:ring-indigo-500 rounded px-1 -my-0.5 font-bold"
                >
                  <option value="guest-demo" className="bg-[#0f172a] text-slate-100">Guest Demo (Default)</option>
                  <option value="anvikas.teachme@gmail.com" className="bg-[#0f172a] text-slate-100">anvikas.teachme@gmail.com (Active)</option>
                </select>
                <button
                  onClick={handleGoogleLogin}
                  className="text-[10px] text-white hover:bg-[#334155] bg-slate-700 border border-slate-600 rounded px-2 py-0.5 font-bold cursor-pointer font-mono flex items-center gap-1 transition-colors text-xs shrink-0"
                >
                  <svg className="w-2.5 h-2.5" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  </svg>
                  Sync Real GMail
                </button>
              </div>
            )}
            
            {/* Gemini online indicator */}
            <div className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-medium flex items-center gap-1.5 border ${
              geminiOnline 
                ? 'bg-sky-500/10 text-sky-400 border-sky-400/25' 
                : 'bg-amber-500/10 text-amber-400 border-amber-400/25 animate-pulse'
            }`}>
              <Sparkles className={`w-3 h-3 ${geminiOnline ? 'animate-spin' : ''}`} />
              AI ENG: {geminiOnline ? 'GEMINI ACTIVE' : 'SIMULATION MODE'}
            </div>

            {/* Completed Habits badge counter */}
            <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full px-2.5 py-1 text-[10px] font-mono font-medium flex items-center gap-1">
              🎉 STREAK: {completedChallengesCount} CHALLENGES COMPLETED
            </div>

          </div>

        </div>
      </header>

      {/* 2. Main content panels with sub-tabs */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Introduction Section describing user pain points addressed */}
        <div className="bg-gradient-to-r from-slate-900 to-[#1e293b] border border-[#334155] rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 rounded-full bg-slate-800 opacity-20 blur-3xl pointer-events-none" />
          
          <div className="max-w-3xl space-y-3">
            <span className="text-[10px] bg-sky-500/10 text-sky-400 border border-sky-400/20 px-2.5 py-1 rounded-md font-mono font-bold tracking-wider uppercase inline-block">
              Solving the Gaps in monarch money, copilot & rocket money
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Behavioral Finance, Transparent Categorizations & Bulletproof Sync
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              We did a deep-dive analysis on why users delete leading fintech apps and resolved their primary complaints.
              No complex bank sync fails, no black-box sorting algorithms, and no generic static charts. Customize direct parsing rules, oversee AI model reasoning logs, and work with a proactive behavioral habit therapist.
            </p>
          </div>
        </div>

        {/* Tab switcher buttons bar */}
        <div className="flex bg-slate-900/60 p-1 rounded-xl border border-slate-800 gap-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 min-w-[120px] py-2.5 px-4 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'dashboard' 
                ? 'bg-slate-800 text-white border border-slate-700 shadow-sm' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" /> Cockpit Ledger
          </button>
          
          <button
            onClick={() => setActiveTab('sync')}
            className={`flex-1 min-w-[120px] py-2.5 px-4 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer relative ${
              activeTab === 'sync' 
                ? 'bg-slate-800 text-white border border-slate-700 shadow-sm' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Mail className="w-4 h-4" /> Ingest Sync
            {unreadEmailsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-sky-500 text-[10px] text-white flex items-center justify-center font-bold animate-bounce shadow">
                {unreadEmailsCount}
              </span>
            )}
          </button>
          
          <button
            onClick={() => setActiveTab('coach')}
            className={`flex-1 min-w-[120px] py-2.5 px-4 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'coach' 
                ? 'bg-slate-800 text-white border border-slate-700 shadow-sm' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Fin Habit Coach
          </button>

          <button
            onClick={() => setActiveTab('rules')}
            className={`flex-1 min-w-[120px] py-2.5 px-4 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'rules' 
                ? 'bg-slate-800 text-white border border-slate-700 shadow-sm' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" /> Mapping Rules
          </button>
        </div>

        {/* Tab content renderer loader */}
        {isLoading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-slate-400 text-xs font-mono">Synchronizing transaction sheets...</p>
          </div>
        ) : (
          <div className="space-y-6">
            
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <SpendingCharts transactions={transactions} budgets={budgets} />
                <Dashboard 
                  transactions={transactions} 
                  budgets={budgets}
                  activeChallengesCount={activeChallenges.length}
                  unreadEmailsCount={unreadEmailsCount}
                  onResetDatabase={handleResetDatabase}
                  onDeleteTransaction={handleDeleteTransaction}
                  onChangeBudgetLimit={handleChangeBudgetLimit}
                />
              </div>
            )}

            {activeTab === 'sync' && (
              <IngestionHub 
                onTransactionAdded={handleTransactionAdded} 
                mockEmails={mockEmails}
                onEmailsUpdated={setMockEmails}
                onRefreshTransactions={fetchAllData}
                userId={currentUser}
                googleUser={googleUser}
                onGoogleLogin={handleGoogleLogin}
                onGoogleLogout={handleGoogleLogout}
              />
            )}

            {activeTab === 'coach' && (
              <FinanceCoach 
                onChallengeAccepted={handleChallengeAccepted}
                activeChallenges={activeChallenges}
                onCompleteChallenge={handleCompleteChallenge}
                userId={currentUser}
              />
            )}

            {activeTab === 'rules' && (
              <RuleBuilder 
                transactions={transactions}
                rules={customRules}
                onRuleAdded={handleAddCustomRule}
                onRuleDeleted={handleDeleteCustomRule}
                onRecategorize={handleRecategorizeTransaction}
              />
            )}

          </div>
        )}

      </main>

      {/* Humble Footer line */}
      <footer className="mt-20 py-8 bg-slate-950/40 border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-slate-500 font-mono tracking-wide">
          Coach Fin – Automated Categorization and Spending Behavior Engine. Built with Gemini AI.
        </div>
      </footer>

    </div>
  );
}
