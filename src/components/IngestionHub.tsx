import React, { useState, useEffect } from 'react';
import { EmailMock, Transaction } from '../types';
import { 
  Mail, 
  CheckCircle2, 
  ArrowRight, 
  UploadCloud, 
  PlusCircle, 
  RefreshCw, 
  Search, 
  Lock, 
  Sparkles, 
  AlertCircle, 
  Inbox,
  CheckCircle,
  HelpCircle,
  TrendingDown
} from 'lucide-react';
import { listRecentGmailMessages, GmailMessage } from '../lib/gmail-service';
import { getAccessToken } from '../lib/auth-service';

interface IngestionHubProps {
  onTransactionAdded: (tx: Transaction) => void;
  mockEmails: EmailMock[];
  onEmailsUpdated: (emails: EmailMock[]) => void;
  onRefreshTransactions: () => void;
  userId?: string;
  googleUser?: any;
  onGoogleLogin?: () => Promise<void>;
  onGoogleLogout?: () => Promise<void>;
}

export default function IngestionHub({ 
  onTransactionAdded, 
  mockEmails, 
  onEmailsUpdated, 
  onRefreshTransactions, 
  userId,
  googleUser,
  onGoogleLogin,
  onGoogleLogout
}: IngestionHubProps) {
  const [activeTab, setActiveTab ] = useState<'emails' | 'paste' | 'manual'>('emails');
  const [activeSubTab, setActiveSubTab] = useState<'sandbox' | 'realtime'>(googleUser ? 'realtime' : 'sandbox');
  const [pastedEmail, setPastedEmail] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parsingSuccess, setParsingSuccess] = useState<string | null>(null);

  // Real Gmail Sync states
  const [realEmails, setRealEmails] = useState<GmailMessage[]>([]);
  const [isLoadingRealEmails, setIsLoadingRealEmails] = useState(false);
  const [realEmailError, setRealEmailError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Manual transaction state
  const [manualAmount, setManualAmount] = useState('');
  const [manualMerchant, setManualMerchant] = useState('');
  const [manualCategory, setManualCategory] = useState('Food & Dining');
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);

  // Read mock emails from parent or api
  const scanEmailReceipt = async (emailId: string) => {
    setIsParsing(true);
    setParsingSuccess(null);
    try {
      const response = await fetch('/api/parse-email', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(userId ? { 'x-user-id': userId } : {})
        },
        body: JSON.stringify({ emailId })
      });

      if (response.ok) {
        const data = await response.json();
        onTransactionAdded(data.transaction);
        setParsingSuccess(`parsed-${emailId}`);
        
        // Update local email status to imported
        onEmailsUpdated(mockEmails.map(e => e.id === emailId ? { ...e, status: 'imported' } : e));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsParsing(false);
    }
  };

  const handlePasteParse = async () => {
    if (!pastedEmail.trim()) return;
    setIsParsing(true);
    setParsingSuccess(null);

    try {
      const response = await fetch('/api/parse-email', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(userId ? { 'x-user-id': userId } : {})
        },
        body: JSON.stringify({ rawText: pastedEmail })
      });

      if (response.ok) {
        const data = await response.json();
        onTransactionAdded(data.transaction);
        setParsingSuccess('pasted');
        setPastedEmail('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsParsing(false);
    }
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualAmount || !manualMerchant) return;
    setIsParsing(true);

    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(userId ? { 'x-user-id': userId } : {})
        },
        body: JSON.stringify({
          amount: manualAmount,
          merchant: manualMerchant,
          category: manualCategory,
          date: manualDate,
          source: 'manual',
          sourceDetail: 'Manual Ledger input'
        })
      });

      if (response.ok) {
        const tx = await response.json();
        onTransactionAdded(tx);
        setManualAmount('');
        setManualMerchant('');
        setParsingSuccess('manual');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsParsing(false);
    }
  };

  const handleCsvImport = () => {
    setIsParsing(true);
    // Simulate reading CSV entries
    setTimeout(() => {
      const sampleCsvTxs = [
        {
          id: `tx-csv-1-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          amount: 88.00,
          merchant: "Home Depot",
          category: "Shopping & Retail",
          source: "csv" as const,
          sourceDetail: "CSV File Upload",
          aiConfidence: 100,
          aiReasoning: "Standard CSV line match.",
          status: "categorized" as const
        },
        {
          id: `tx-csv-2-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          amount: 11.20,
          merchant: "CVS Pharmacy",
          category: "Other",
          source: "csv" as const,
          sourceDetail: "CSV File Upload",
          aiConfidence: 100,
          aiReasoning: "Standard CSV line match.",
          status: "needs_review" as const
        }
      ];

      sampleCsvTxs.forEach(t => onTransactionAdded(t));
      setIsParsing(false);
      setParsingSuccess('csv');
    }, 1200);
  };

  // Real GMail Sync actions
  const fetchRealGmail = async (customQuery = '') => {
    setIsLoadingRealEmails(true);
    setRealEmailError(null);
    try {
      const token = getAccessToken();
      if (!token) {
        setRealEmailError("To access live transactional statements, connect your Google Account below.");
        setIsLoadingRealEmails(false);
        return;
      }
      const emails = await listRecentGmailMessages(token, customQuery);
      setRealEmails(emails);
    } catch (err: any) {
      console.error(err);
      setRealEmailError(err.message || "Failed to scan live GMail accounts. Try re-connecting to refresh permissions.");
    } finally {
      setIsLoadingRealEmails(false);
    }
  };

  const scanRealGmailReceipt = async (email: GmailMessage) => {
    setIsParsing(true);
    setParsingSuccess(null);
    try {
      const denseText = `From Sender: ${email.sender}
Sent Date: ${email.date}
Subject Statement: ${email.subject}
Snippet Preview: ${email.snippet}

Full Decoded Transfer Content:
${email.body}`;

      const response = await fetch('/api/parse-email', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(userId ? { 'x-user-id': userId } : {})
        },
        body: JSON.stringify({ rawText: denseText })
      });

      if (response.ok) {
        const data = await response.json();
        onTransactionAdded(data.transaction);
        setParsingSuccess(`real-${email.id}`);
        
        // Mark as imported locally to feedback instantly
        setRealEmails(prev => prev.map(e => e.id === email.id ? { ...e, status: 'imported' } : e));
      } else {
        const errVal = await response.text();
        console.error("Server parse failed:", errVal);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsParsing(false);
    }
  };

  const handleGmailSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRealGmail(searchQuery);
  };

  // Auto scan when user changes or first logs in
  useEffect(() => {
    if (googleUser) {
      fetchRealGmail();
      setActiveSubTab('realtime');
    } else {
      setActiveSubTab('sandbox');
    }
  }, [googleUser]);

  return (
    <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl h-full shadow-sm backdrop-blur-sm overflow-hidden flex flex-col">
      <div className="px-6 pt-5 pb-3 border-b border-slate-800">
        <h3 className="text-base font-bold text-white mb-1">Flexi-Ingest Transaction Sync</h3>
        <p className="text-xs text-slate-400">Fetch real-time transaction receipts, credit card bills, and payment alerts from GPay, PhonePe, Cred, and bank statements.</p>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-slate-800 text-xs text-slate-400 font-medium">
        <button
          onClick={() => { setActiveTab('emails'); setParsingSuccess(null); }}
          className={`flex-1 py-3 text-center border-b-2 hover:text-white transition-all cursor-pointer ${
            activeTab === 'emails' ? 'border-sky-500 text-white bg-slate-900/40' : 'border-transparent'
          }`}
        >
          📧 Linked Emails & Billings
        </button>
        <button
          onClick={() => { setActiveTab('paste'); setParsingSuccess(null); }}
          className={`flex-1 py-3 text-center border-b-2 hover:text-white transition-all cursor-pointer ${
            activeTab === 'paste' ? 'border-sky-500 text-white bg-slate-900/40' : 'border-transparent'
          }`}
        >
          📋 Paste Receipt/Bill
        </button>
        <button
          onClick={() => { setActiveTab('manual'); setParsingSuccess(null); }}
          className={`flex-1 py-3 text-center border-b-2 hover:text-white transition-all cursor-pointer ${
            activeTab === 'manual' ? 'border-sky-500 text-white bg-slate-900/40' : 'border-transparent'
          }`}
        >
          ✏️ Manual Ingest
        </button>
      </div>

      {/* Main workspace inner content */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        
        {/* TAB 1: EMAILS AND BILLINGS */}
        {activeTab === 'emails' && (
          <div className="space-y-4">
            
            {/* Sub-tabs for Sandbox vs Real-time */}
            <div className="flex bg-slate-900/50 p-0.5 rounded-lg border border-slate-800 gap-1 text-xs">
              <button
                onClick={() => { setActiveSubTab('sandbox'); setParsingSuccess(null); }}
                className={`flex-1 py-1.5 rounded-md font-bold transition-all cursor-pointer ${
                  activeSubTab === 'sandbox' 
                    ? 'bg-slate-800 text-white border border-slate-700/60 shadow-sm' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                📋 Simulated Sandbox Index
              </button>
              <button
                onClick={() => { setActiveSubTab('realtime'); setParsingSuccess(null); }}
                className={`flex-1 py-1.5 rounded-md font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeSubTab === 'realtime' 
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                🔌 Live Real-Time Gmail Sync
                {googleUser && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>}
              </button>
            </div>

            {/* SUB-TAB A: SIMULATED BACKEND INDEX */}
            {activeSubTab === 'sandbox' && (
              <div className="space-y-4">
                <div className="bg-slate-900/40 p-3.5 border border-slate-800 rounded-xl text-xs text-slate-400 leading-normal">
                  🔒 <strong>Simulated Sandbox Index:</strong> Avoid linking passwords. We simulated a synced workspace mail index below. Hit <strong>“Inject Gemini Scan”</strong> to parse invoice structures securely into your budget sheets.
                </div>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {mockEmails.map((email) => {
                    const isImported = email.status === 'imported';
                    const wasJustParsed = parsingSuccess === `parsed-${email.id}`;

                    return (
                      <div 
                        key={email.id} 
                        className={`p-3.5 rounded-xl border transition-all ${
                          isImported 
                            ? 'bg-slate-900/35 border-slate-800/80 secrecy-blur opacity-65' 
                            : 'bg-slate-800/50 border-slate-700/60 hover:border-sky-500/50'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="w-2 h-2 rounded-full bg-sky-400"></span>
                              <span className="text-xs font-mono font-bold text-slate-300 truncate">{email.sender}</span>
                            </div>
                            <h4 className="text-xs font-semibold text-white truncate">{email.subject}</h4>
                            <p className="text-[10px] text-slate-400 font-mono mt-1">{email.date}</p>
                          </div>
                          
                          <div className="text-right flex flex-col items-end shrink-0">
                            {email.estimatedAmount && (
                              <span className="text-xs font-mono font-bold text-slate-200 mb-2">
                                ${email.estimatedAmount.toFixed(2)}
                              </span>
                            )}
                            
                            {isImported ? (
                              <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-md">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Scanned
                              </span>
                            ) : (
                              <button
                                onClick={() => scanEmailReceipt(email.id)}
                                disabled={isParsing}
                                className="text-[11px] bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 disabled:opacity-55 cursor-pointer shadow-sm font-bold"
                              >
                                Scan Now <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {mockEmails.every(e => e.status === 'imported') && (
                    <div className="text-center py-6 text-slate-500 text-xs">
                      👏 Fantastic! All workspace mails have been evaluated with Gemini parsing.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SUB-TAB B: REAL TIME LIVE WORKSPACE */}
            {activeSubTab === 'realtime' && (
              <div className="space-y-4">
                
                {/* Promo message / OAuth gate */}
                {!googleUser ? (
                  <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-4 text-center">
                    <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto text-indigo-400">
                      <Lock className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5">
                      <h4 className="text-sm font-bold text-white">Secure Google Workspace Integration</h4>
                      <p className="text-xs text-slate-350 leading-relaxed max-w-md mx-auto">
                        Link your real Gmail account to instantly search and import transactions. Perfect for catching recurring credit card bills, online purchase receipts, and payment alerts from platforms like <strong>Cred, PhonePe, and GPay</strong>.
                      </p>
                    </div>

                    <div className="bg-slate-950/40 p-3 rounded-lg text-[11px] text-slate-400 max-w-sm mx-auto leading-relaxed border border-slate-800">
                      🔒 Your OAuth token is stored <strong>strictly in memory</strong> and never saved to the server. Under Google Workspace agreements, we only query transaction related messages.
                    </div>

                    <div className="pt-2 flex justify-center">
                      <button 
                        onClick={onGoogleLogin}
                        className="gsi-material-button text-xs py-1 hover:brightness-110 active:brightness-95 cursor-pointer shadow-md inline-flex items-center"
                        style={{ background: 'white', color: '#1f2937', fontWeight: 600, padding: '10px 18px', borderRadius: '8px' }}
                      >
                        <div className="gsi-material-button-content-wrapper flex items-center gap-2">
                          <div className="gsi-material-button-icon flex shrink-0">
                            <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4">
                              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                            </svg>
                          </div>
                          <span className="gsi-material-button-contents font-bold">Connect My Gmail Inbox</span>
                        </div>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    
                    {/* Live search input filter */}
                    <form onSubmit={handleGmailSearchSubmit} className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input 
                          type="text" 
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search receipts: PhonePe, Cred, GPay, Uber, Credit Card, electricity..."
                          className="w-full pl-9 pr-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 text-slate-100 font-sans"
                        />
                      </div>
                      <button 
                        type="submit"
                        disabled={isLoadingRealEmails || isParsing}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        Search Inbox
                      </button>
                      <button 
                        type="button"
                        onClick={() => fetchRealGmail(searchQuery)}
                        disabled={isLoadingRealEmails || isParsing}
                        className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-200 transition-colors disabled:opacity-50 cursor-pointer"
                        title="Force reload inbox email indices"
                      >
                        <RefreshCw className={`w-4 h-4 ${isLoadingRealEmails ? 'animate-spin text-sky-400' : ''}`} />
                      </button>
                    </form>

                    {/* error display */}
                    {realEmailError && (
                      <div className="p-3 bg-red-500/10 border border-red-500/25 text-red-400 rounded-xl flex items-start gap-2 text-xs">
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <p>{realEmailError}</p>
                      </div>
                    )}

                    {/* Results list */}
                    {isLoadingRealEmails ? (
                      <div className="py-12 text-center space-y-2">
                        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                        <p className="text-[11px] text-slate-400 font-mono">Querying live transaction notifications via Gmail securely...</p>
                      </div>
                    ) : realEmails.length === 0 ? (
                      <div className="py-10 text-center text-slate-500 text-xs bg-slate-900/20 border border-slate-800 rounded-xl flex flex-col items-center justify-center gap-2">
                        <Inbox className="w-8 h-8 opacity-40" />
                        <p>No transaction statement emails matching the financial query were found.</p>
                        <p className="text-[10px] text-indigo-400">Tip: Type 'PhonePe' or 'Cred' above to pull specific platform alerts.</p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                        {realEmails.map((email) => {
                          const isImported = email.status === 'imported';
                          const wasJustParsed = parsingSuccess === `real-${email.id}`;

                          return (
                            <div 
                              key={email.id} 
                              className={`p-3.5 rounded-xl border transition-all ${
                                isImported 
                                  ? 'bg-slate-900/35 border-slate-850 opacity-60' 
                                  : 'bg-indigo-950/20 border-indigo-500/15 hover:border-indigo-500/40'
                              }`}
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 shrink-0"></span>
                                    <span className="text-[10px] font-mono font-bold text-slate-300 truncate max-w-[150px]">{email.sender}</span>
                                    {email.sender.toLowerCase().includes('cred') && <span className="text-[9px] bg-sky-500/10 text-sky-400 border border-sky-500/20 px-1 py-0.5 rounded font-mono font-bold uppercase scale-90">CRED BILL</span>}
                                    {email.sender.toLowerCase().includes('phonepe') && <span className="text-[9px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-1 py-0.5 rounded font-mono font-bold uppercase scale-90">PhonePe</span>}
                                    {email.sender.toLowerCase().includes('google') && <span className="text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1 py-0.5 rounded font-mono font-bold uppercase scale-90">GPay</span>}
                                  </div>
                                  <h4 className="text-xs font-semibold text-white leading-normal mb-1">{email.subject}</h4>
                                  <p className="text-[10px] text-slate-450 truncate font-mono">{email.snippet}</p>
                                  <p className="text-[9px] text-indigo-400 font-mono mt-1">{email.date}</p>
                                </div>
                                
                                <div className="text-right flex flex-col items-end shrink-0 pl-2">
                                  {email.estimatedAmount ? (
                                    <span className="text-xs font-mono font-bold text-slate-150 mb-2 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800">
                                      {email.subject.includes('₹') || email.body.includes('₹') || email.sender.includes('.in') ? '₹' : '$'}
                                      {email.estimatedAmount.toFixed(2)}
                                    </span>
                                  ) : (
                                    <span className="text-[9px] text-slate-450 mb-2 font-mono italic">Pending Scan</span>
                                  )}
                                  
                                  {isImported ? (
                                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-md">
                                      <CheckCircle className="w-3.5 h-3.5" /> Ingested
                                    </span>
                                  ) : (
                                    <button
                                      onClick={() => scanRealGmailReceipt(email)}
                                      disabled={isParsing}
                                      className="text-[11px] bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 disabled:opacity-55 cursor-pointer shadow-sm font-bold"
                                    >
                                      Scan Receipts <Sparkles className="w-3 h-3 text-sky-300" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                  </div>
                )}

              </div>
            )}

          </div>
        )}

        {/* TAB 2: PASTE RECEIPT TEXT */}
        {activeTab === 'paste' && (
          <div className="space-y-4 flex-1 flex flex-col">
            <label className="text-xs font-bold text-slate-300 block">Paste email contents or digital receipt:</label>
            <textarea
              value={pastedEmail}
              onChange={(e) => setPastedEmail(e.target.value)}
              placeholder={`Example:\nFrom: orders@apple.com\nSubject: Your invoice is ready\n\nApple One Bundle - Subtotal $32.95\nPayment completed on June 2, 2026.`}
              rows={8}
              className="w-full flex-1 p-3 text-xs bg-slate-900 border border-slate-700 rounded-xl focus:outline-none focus:border-sky-500 text-slate-200 font-mono resize-none leading-relaxed"
            />
            
            <div className="flex gap-2">
              <button
                onClick={handlePasteParse}
                disabled={isParsing || !pastedEmail.trim()}
                className="flex-1 text-center py-2.5 bg-sky-600 hover:bg-sky-500 rounded-xl text-white font-bold text-xs transition-colors disabled:opacity-55 cursor-pointer shadow-md font-bold"
              >
                {isParsing ? '🤖 Gemini extracting parameters...' : '🤖 Extract & Categorize Receipt'}
              </button>
              <button
                onClick={handleCsvImport}
                disabled={isParsing}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-200 text-xs font-bold transition-all flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" /> CSV Sync
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: MANUAL TRANSACTION FORM */}
        {activeTab === 'manual' && (
          <form onSubmit={handleManualAdd} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1 font-mono uppercase">Merchant Name</label>
                <input
                  type="text"
                  required
                  value={manualMerchant}
                  onChange={(e) => setManualMerchant(e.target.value)}
                  placeholder="e.g. Costco, Trader Joes, CRED"
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1 font-mono uppercase">Amount</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  placeholder="24.95"
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1 font-mono uppercase">Category</label>
                <select
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white focus:outline-none"
                >
                  {['Housing', 'Food & Dining', 'Transportation', 'Shopping & Retail', 'Subscriptions & Entertainment', 'Health & Fitness', 'Utilities', 'Travel', 'Other'].map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1 font-mono uppercase">Transaction Date</label>
                <input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isParsing}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer mt-2 font-bold"
            >
              <PlusCircle className="w-4 h-4" /> Add to Sheets Ledger
            </button>
          </form>
        )}

        {/* FEEDBACK STATUS */}
        {parsingSuccess && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-center flex items-center justify-center gap-2 animate-pulse text-xs">
            <CheckCircle2 className="w-4 h-4" /> 
            {parsingSuccess === 'pasted' && 'Successfully extracted elements with Gemini and added transaction.'}
            {parsingSuccess.startsWith('parsed-') && 'Simulated email statement scanned and saved dynamically.'}
            {parsingSuccess.startsWith('real-') && 'Real-time Gmail statement parsed successfully via Gemini! Sync is live.'}
            {parsingSuccess === 'manual' && 'Manual record incorporated successfully.'}
            {parsingSuccess === 'csv' && 'Simulated CSV sheets loaded perfectly.'}
          </div>
        )}

      </div>
    </div>
  );
}
