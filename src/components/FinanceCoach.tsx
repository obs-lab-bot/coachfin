import React, { useState, useRef, useEffect } from 'react';
import { CoachMessage, SpendingHabitInsight } from '../types';
import { Sparkles, MessageSquare, Send, CheckCircle, Flame, Target } from 'lucide-react';

interface FinanceCoachProps {
  onChallengeAccepted: (challenge: { title: string; description: string; savingsPotential: number; category: string }) => void;
  activeChallenges: Array<{ title: string; description: string; savingsPotential: number; category: string }>;
  onCompleteChallenge: (title: string) => void;
  userId?: string;
}

export default function FinanceCoach({ onChallengeAccepted, activeChallenges, onCompleteChallenge, userId }: FinanceCoachProps) {
  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      id: 'welcome',
      sender: 'coach',
      text: "👋 Hey there! I'm **Coach Fin**, your personal financial habit specialist.\n\nUnlike traditional apps that just show you dry pie charts, I analyze the **behavior** behind your transactions. Let's find your invisible leaks, cancellation opportunities, and set some customized habit challenges.\n\n**Select one of the shortcuts below, or ask me anything about your current budget!**",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentAction, setCurrentAction] = useState<{
    title: string;
    description: string;
    savingsPotential: number;
    category: string;
  } | null>({
    title: "Brew Espresso Challenge",
    description: "Prepare delicious specialty espresso drinks at home for 4 days instead of making Starbucks micro-payments.",
    savingsPotential: 30,
    category: "Food & Dining"
  });

  const [diagnosticInsights, setDiagnosticInsights] = useState<SpendingHabitInsight[]>([]);
  const [isDiagnosing, setIsDiagnosing] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initial Diagnostic triggers
  const triggerDiagnostic = async () => {
    setIsDiagnosing(true);
    try {
      const response = await fetch('/api/coach/diagnostic', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(userId ? { 'x-user-id': userId } : {})
        },
      });
      if (response.ok) {
        const data = await response.json();
        setDiagnosticInsights(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsDiagnosing(false);
    }
  };

  useEffect(() => {
    triggerDiagnostic();
  }, [userId]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: CoachMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const chatHistory = [...messages, userMsg].map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const res = await fetch('/api/coach/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(userId ? { 'x-user-id': userId } : {})
        },
        body: JSON.stringify({ messages: chatHistory })
      });

      if (res.ok) {
        const data = await res.json();
        
        const coachMsg: CoachMessage = {
          id: `coach-${Date.now()}`,
          sender: 'coach',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        
        setMessages(prev => [...prev, coachMsg]);
        if (data.suggestedAction) {
          setCurrentAction(data.suggestedAction);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      
      {/* Dynamic Spent Habit Chat Client */}
      <div className="xl:col-span-2 bg-[#1e293b]/70 border border-[#334155] rounded-2xl flex flex-col h-[520px] shadow-sm backdrop-blur-sm overflow-hidden">
        {/* Header toolbar */}
        <div className="px-6 py-4 bg-slate-800/80 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-400/30 text-indigo-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                Coach Fin <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">Cognitive Behavior spending assistant</p>
            </div>
          </div>
          <button 
            onClick={triggerDiagnostic}
            className="text-[11px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 font-medium text-slate-200 transition-all cursor-pointer"
          >
            🔄 Diagnostics
          </button>
        </div>

        {/* Message body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((m) => {
            const isUser = m.sender === 'user';
            return (
              <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser 
                    ? 'bg-blue-600 text-white rounded-br-none' 
                    : 'bg-slate-800/90 text-slate-100 border border-slate-700/60 rounded-bl-none'
                }`}>
                  {/* Quick markdown substitute parser for basic bolding */}
                  <div className="space-y-2 whitespace-pre-wrap">
                    {m.text.split('\n\n').map((paragraph, idx) => {
                      // basic replacement for bolding **text** to nice UI tags
                      const formatted = paragraph.split('**').map((chunk, cIdx) => {
                        return cIdx % 2 === 1 ? <strong key={cIdx} className="text-sky-300 font-bold">{chunk}</strong> : chunk;
                      });
                      return <p key={idx}>{formatted}</p>;
                    })}
                  </div>
                  <div className="text-[10px] text-slate-400 text-right mt-1.5 font-mono">
                    {m.timestamp}
                  </div>
                </div>
              </div>
            );
          })}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-slate-800/90 text-slate-300 border border-slate-700/60 rounded-2xl rounded-bl-none px-5 py-3.5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce delay-75"></span>
                <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce delay-150"></span>
                <span className="text-xs text-slate-400 font-mono ml-1">Fin is auditing budget sheets...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Shortcuts / suggestions panel */}
        <div className="px-6 py-2 bg-slate-900/30 border-t border-slate-800 flex flex-wrap gap-2">
          {[
            "Where is my invisible spend leaking?",
            "How can I lock in $100 this week?",
            "Audit my entertainment subscriptions",
            "Give me a spending challenge"
          ].map((sc) => (
            <button
              key={sc}
              onClick={() => handleSendMessage(sc)}
              className="text-[11px] font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
            >
              🚀 {sc}
            </button>
          ))}
        </div>

        {/* Input box */}
        <div className="p-4 bg-slate-800/80 border-t border-slate-700 flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputText)}
            placeholder="Discuss subscriptions, ask for habit advice, or ask custom questions..."
            className="flex-1 px-4 py-2 bg-slate-900 border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400 text-sm text-white"
          />
          <button
            onClick={() => handleSendMessage(inputText)}
            disabled={!inputText.trim() || isLoading}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white font-medium flex items-center gap-1.5 transition-all transition-colors disabled:opacity-50 cursor-pointer text-sm"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </div>
      </div>

      {/* Spend Challenges & Diagnostic Cards */}
      <div className="space-y-6">
        
        {/* Active Action / Accepted Spending Challenge Badge */}
        {currentAction && (
          <div className="bg-[#1e293b]/70 border border-amber-500/30 h-fit rounded-2xl p-5 shadow-sm backdrop-blur-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 opacity-10">
              <Flame className="w-20 h-20 text-amber-500" />
            </div>
            
            <div className="flex items-center gap-2 mb-3">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                <Flame className="w-3 h-3 text-amber-400 animate-pulse" /> RECOMMENDED HABIT CHALLENGE
              </span>
            </div>

            <h4 className="text-base font-bold text-white mb-1.5">{currentAction.title}</h4>
            <p className="text-xs text-slate-300 mb-4 leading-relaxed">{currentAction.description}</p>
            
            <div className="flex justify-between items-center bg-slate-900/60 p-3 rounded-xl border border-slate-800 mb-4 text-xs font-mono">
              <span className="text-slate-400">Potential Savings</span>
              <span className="text-emerald-400 font-bold text-sm">+${currentAction.savingsPotential}</span>
            </div>

            <button
              onClick={() => {
                onChallengeAccepted(currentAction);
                setCurrentAction(null);
              }}
              className="w-full text-center px-4 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 rounded-xl text-slate-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Target className="w-4 h-4" /> Start Challenge Badge
            </button>
          </div>
        )}

        {/* Habit Challenges Stack */}
        <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-5 shadow-sm backdrop-blur-sm">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            🎯 Active Practice Badges ({activeChallenges.length})
          </h3>

          {activeChallenges.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs">
              Talk to Coach Fin or accept the recommended challenge above to activate gamified spending challenges!
            </div>
          ) : (
            <div className="space-y-3">
              {activeChallenges.map((challenge, index) => (
                <div key={index} className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mt-0.5">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <h4 className="text-xs font-bold text-slate-200 truncate">{challenge.title}</h4>
                      <span className="text-[10px] font-mono font-bold text-emerald-400">+${challenge.savingsPotential}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-normal mt-0.5">{challenge.description}</p>
                    
                    <button
                      onClick={() => onCompleteChallenge(challenge.title)}
                      className="mt-2 text-[10px] font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle className="w-3 h-3" /> Mark Habits Completed!
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Automatic Diagnostics Leak Detector */}
        <div className="bg-[#1e293b]/70 border border-[#334155] rounded-2xl p-5 shadow-sm backdrop-blur-sm">
          <h3 className="text-sm font-bold text-white mb-3">
            🔍 AI Spend Drills (Automated Audits)
          </h3>
          
          {isDiagnosing ? (
            <div className="text-center py-6 space-y-2 text-slate-400 text-xs">
              <span className="block animate-spin font-mono text-base">⚙️</span>
              <p>Scanning historical records for leak anomalies...</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {(diagnosticInsights.length > 0 ? diagnosticInsights : getSimulatedInsights()).map((ins) => (
                <div key={ins.id} className="text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-200">{ins.title}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                      ins.impact === 'High' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/25' :
                      ins.impact === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/25' :
                      'bg-slate-500/10 text-slate-400'
                    }`}>
                      {ins.impact} Impact
                    </span>
                  </div>
                  <p className="text-slate-400 leading-normal text-[11px] mb-1">{ins.description}</p>
                  <div className="bg-slate-900/60 p-2 rounded-lg text-[10px] italic text-sky-300">
                    💡 <strong>Action:</strong> {ins.actionStep}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}

function getSimulatedInsights() {
  return [
    {
      id: "ins-1",
      title: "Defeat Convenience Delivery Markup",
      description: "Dining delivery platforms pack a premium markup and platform fees that lift bill costs by 35% compared to walking in.",
      impact: "High" as const,
      category: "Food & Dining",
      savingsPotential: 75,
      actionStep: "Delete food ordering applications for 10 days and call local dine-ins directly for rapid pedestrian pick-up."
    },
    {
      id: "ins-2",
      title: "The Phantom Subscription Purge",
      description: "Multiple entertainment subscriptions and digital items (Netflix, Spotify, ChatGPT) are auto-debiting $50+ monthly.",
      impact: "Medium" as const,
      category: "Subscriptions & Entertainment",
      savingsPotential: 34,
      actionStep: "Audit recurring licenses on Spotify and Netflix. Consider sharing household family slots."
    }
  ];
}
