export type TransactionSource = 'email' | 'manual' | 'csv' | 'simulated_sync';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  merchant: string;
  category: string;
  source: TransactionSource;
  sourceDetail?: string; // e.g. "Gmail Scan: Uber Receipt", "CSV Import", etc.
  rawText?: string; // Original email text or record
  aiConfidence: number; // 0-100
  aiReasoning?: string;
  status: 'categorized' | 'needs_review';
}

export interface CategoryRule {
  id: string;
  pattern: string; // Keyword or regex
  targetCategory: string;
}

export interface SpendingHabitInsight {
  id: string;
  title: string;
  description: string;
  impact: 'High' | 'Medium' | 'Low';
  category: string;
  savingsPotential: number;
  actionStep: string;
}

export interface EmailMock {
  id: string;
  sender: string;
  subject: string;
  date: string;
  body: string;
  status: 'unread' | 'imported' | 'ignored';
  estimatedAmount?: number;
}

export interface BudgetLimit {
  category: string;
  limit: number;
  spent: number;
}

export interface CoachMessage {
  id: string;
  sender: 'user' | 'coach';
  text: string;
  timestamp: string;
}
