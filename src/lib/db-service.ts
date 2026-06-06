import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  deleteDoc, 
  collection, 
  getDocs, 
  query 
} from 'firebase/firestore';
import { Transaction, CategoryRule, BudgetLimit, EmailMock } from '../types';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "ai-studio-aebc429f-ac08-4cc9-8d34-61b48d56283c");

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null, userId?: string) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: userId || 'unknown'
    },
    operationType,
    path
  };
  console.error('Firestore Error Details: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Global default datasets for seeding new users instantly
const DEFAULT_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-1",
    date: "2026-06-05",
    amount: 14.50,
    merchant: "Starbucks",
    category: "Food & Dining",
    source: "manual",
    sourceDetail: "Manual Entry",
    aiConfidence: 100,
    aiReasoning: "Self-classified by user.",
    status: "categorized"
  },
  {
    id: "tx-2",
    date: "2026-06-04",
    amount: 45.12,
    merchant: "Uber *Trip",
    category: "Transportation",
    source: "email",
    sourceDetail: "Gmail Scan: Uber Receipt",
    aiConfidence: 95,
    aiReasoning: "AI matched merchant pattern 'Uber' with historical taxonomy for Transportation.",
    status: "categorized"
  },
  {
    id: "tx-3",
    date: "2026-06-03",
    amount: 19.99,
    merchant: "Netflix.com",
    category: "Subscriptions & Entertainment",
    source: "simulated_sync",
    sourceDetail: "Card Account Sync",
    aiConfidence: 98,
    aiReasoning: "Detected monthly subscription pattern for streaming entertainment network.",
    status: "categorized"
  },
  {
    id: "tx-4",
    date: "2026-06-01",
    amount: 120.45,
    merchant: "Safeway Supermarket",
    category: "Food & Dining",
    source: "simulated_sync",
    sourceDetail: "Card Account Sync",
    aiConfidence: 92,
    aiReasoning: "Merchant classified as large supermarket chain; items assumed to be grocery essentials.",
    status: "categorized"
  },
  {
    id: "tx-5",
    date: "2026-05-28",
    amount: 22.00,
    merchant: "ChatGPT Plus",
    category: "Subscriptions & Entertainment",
    source: "email",
    sourceDetail: "Gmail Sync: OpenAI Receipt",
    aiConfidence: 94,
    aiReasoning: "Merchant string matches artificial intelligence research developer utility billing.",
    status: "categorized"
  },
  {
    id: "tx-6",
    date: "2026-05-25",
    amount: 85.00,
    merchant: "Equinox Gym",
    category: "Health & Fitness",
    source: "simulated_sync",
    sourceDetail: "Card Account Sync",
    aiConfidence: 98,
    aiReasoning: "Merchant keyword matches premium athletic and fitness club catalog.",
    status: "categorized"
  },
  {
    id: "tx-7",
    date: "2026-05-24",
    amount: 8.99,
    merchant: "Spotify Premium",
    category: "Subscriptions & Entertainment",
    source: "simulated_sync",
    sourceDetail: "Card Account Sync",
    aiConfidence: 99,
    aiReasoning: "Matched known international audio streaming platform.",
    status: "categorized"
  },
  {
    id: "tx-8",
    date: "2026-05-20",
    amount: 142.30,
    merchant: "Amazon Retailer",
    category: "Shopping & Retail",
    source: "email",
    sourceDetail: "Gmail Sync: Amazon Order Confirm",
    aiConfidence: 72,
    aiReasoning: "Amazon hosts multi-category goods; matched general retail shopping. Highlighted for user verification.",
    status: "needs_review"
  },
  {
    id: "tx-9",
    date: "2026-05-18",
    amount: 32.50,
    merchant: "Chevron Gas",
    category: "Transportation",
    source: "simulated_sync",
    sourceDetail: "Card Account Sync",
    aiConfidence: 95,
    aiReasoning: "Recognized chevron fuel service center for transit.",
    status: "categorized"
  },
  {
    id: "tx-10",
    date: "2026-05-15",
    amount: 1850.00,
    merchant: "Apex Management Group Rent",
    category: "Housing",
    source: "manual",
    sourceDetail: "Manual Entry",
    aiConfidence: 100,
    aiReasoning: "Self-classified by user as rent.",
    status: "categorized"
  }
];

const DEFAULT_EMAILS: EmailMock[] = [
  {
    id: "em-1",
    sender: "receipts@uber.com",
    subject: "Your Friday evening ride with Uber - $24.50",
    date: "2026-06-06",
    body: `Thanks for riding, User!\nHere is your receipt for your trip on Friday June 5, 2026.\n\nTotal Charged: $24.50\nPayment method: Apple Pay (Visa ending in 4321)\n\nRoute: Downtown to Marina District\nTolls and Surcharges: Included\nWe hope you enjoyed your ride.`,
    status: "unread",
    estimatedAmount: 24.50
  },
  {
    id: "em-2",
    sender: "auto-confirm@amazon.com",
    subject: "Your Amazon.com order confirmation - $59.99",
    date: "2026-06-04",
    body: `Order #403-19401-44910\nHello, thanks for your order! We'll let you know when it ships.\n\nItem ordered:\n- Ergonomic Memory Foam Seat Cushion ($54.99)\nShipping & Handling: $5.00\nTax: $0.00\nGrand Total: $59.99\n\nDelivered to your home address on file.`,
    status: "unread",
    estimatedAmount: 59.99
  },
  {
    id: "em-3",
    sender: "no-reply@doordash.com",
    subject: "Your order from Sushi Express is confirmed!",
    date: "2026-06-02",
    body: `DoorDash Receipt\nOrder from: Sushi Express\nDelivered on: June 2, 2026\n\nSubtotal: $28.00\nDelivery Fee: $1.99\nService Fee: $3.00\nDasher Tip: $5.00\nTotal Charged: $37.99\n\nThanks for ordering delicious items through DoorDash!`,
    status: "unread",
    estimatedAmount: 37.99
  },
  {
    id: "em-4",
    sender: "billing@canva.com",
    subject: "Your Canva Pro Invoice for this Month",
    date: "2026-05-29",
    body: `Canva invoice INV-189204-A\nDate: May 29, 2026\n\nService: Canva Pro (Monthly recurring subscription)\nAmount Due: $14.99\nStatus: Paid via MasterCard ending in 9901.\n\nUnlock team sharing and thousands of brand templates.`,
    status: "unread",
    estimatedAmount: 14.99
  }
];

const DEFAULT_RULES: CategoryRule[] = [
  { id: "rule-1", pattern: "Uber", targetCategory: "Transportation" },
  { id: "rule-2", pattern: "Netflix", targetCategory: "Subscriptions & Entertainment" },
  { id: "rule-3", pattern: "Safeway", targetCategory: "Food & Dining" }
];

const DEFAULT_BUDGETS: Omit<BudgetLimit, 'spent'>[] = [
  { category: "Housing", limit: 2000 },
  { category: "Food & Dining", limit: 400 },
  { category: "Transportation", limit: 150 },
  { category: "Shopping & Retail", limit: 200 },
  { category: "Subscriptions & Entertainment", limit: 80 },
  { category: "Health & Fitness", limit: 120 },
  { category: "Utilities", limit: 200 },
  { category: "Travel", limit: 300 },
  { category: "Other", limit: 100 }
];

/**
 * Helper to check initialization state for a user.
 * If empty, seeds default documents so the app loaded is fully functional.
 */
async function ensureSeeded(userId: string): Promise<void> {
  const metaDocRef = doc(db, 'users', userId);
  try {
    const metaDoc = await getDoc(metaDocRef);
    if (metaDoc.exists()) {
      return; // Already initialized
    }

    console.log(`[Seed] Initializing new Firestore workspace for user: ${userId}`);

    // Create user meta
    await setDoc(metaDocRef, { initializedAt: new Date().toISOString() });

    // 1. Seed default transactions
    for (const tx of DEFAULT_TRANSACTIONS) {
      const txRef = doc(db, 'users', userId, 'transactions', tx.id);
      await setDoc(txRef, tx);
    }

    // 2. Seed default emails
    for (const em of DEFAULT_EMAILS) {
      const emRef = doc(db, 'users', userId, 'emails', em.id);
      await setDoc(emRef, em);
    }

    // 3. Seed default rules
    for (const rule of DEFAULT_RULES) {
      const rRef = doc(db, 'users', userId, 'rules', rule.id);
      await setDoc(rRef, rule);
    }

    // 4. Seed default budgets
    for (const b of DEFAULT_BUDGETS) {
      const bRef = doc(db, 'users', userId, 'budgets', b.category);
      await setDoc(bRef, b);
    }

    console.log(`[Seed] Succesfully completed seeding workspace for: ${userId}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}/transactions`, userId);
  }
}

export const dbService = {
  // --- Transactions ---
  async getTransactions(userId: string): Promise<Transaction[]> {
    await ensureSeeded(userId);
    const colPath = `users/${userId}/transactions`;
    try {
      const snap = await getDocs(collection(db, 'users', userId, 'transactions'));
      const items: Transaction[] = [];
      snap.forEach(docSnap => {
        items.push(docSnap.data() as Transaction);
      });
      // Sort newest date first
      return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colPath, userId);
      return [];
    }
  },

  async saveTransaction(userId: string, tx: Transaction): Promise<void> {
    await ensureSeeded(userId);
    const docPath = `users/${userId}/transactions/${tx.id}`;
    try {
      await setDoc(doc(db, 'users', userId, 'transactions', tx.id), tx);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, docPath, userId);
    }
  },

  async deleteTransaction(userId: string, txId: string): Promise<void> {
    await ensureSeeded(userId);
    const docPath = `users/${userId}/transactions/${txId}`;
    try {
      await deleteDoc(doc(db, 'users', userId, 'transactions', txId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, docPath, userId);
    }
  },

  async resetTransactions(userId: string): Promise<Transaction[]> {
    await ensureSeeded(userId);
    try {
      // Clear current transactions
      const snapTxs = await getDocs(collection(db, 'users', userId, 'transactions'));
      for (const d of snapTxs.docs) {
        await deleteDoc(doc(db, 'users', userId, 'transactions', d.id));
      }

      // Re-seed default transactions
      for (const tx of DEFAULT_TRANSACTIONS) {
        await setDoc(doc(db, 'users', userId, 'transactions', tx.id), tx);
      }

      // Status reset for emails
      const snapEms = await getDocs(collection(db, 'users', userId, 'emails'));
      for (const d of snapEms.docs) {
        const em = d.data() as EmailMock;
        em.status = 'unread';
        await setDoc(doc(db, 'users', userId, 'emails', em.id), em);
      }

      return DEFAULT_TRANSACTIONS;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${userId}/transactions`, userId);
      return [];
    }
  },

  // --- Category Rules ---
  async getRules(userId: string): Promise<CategoryRule[]> {
    await ensureSeeded(userId);
    const colPath = `users/${userId}/rules`;
    try {
      const snap = await getDocs(collection(db, 'users', userId, 'rules'));
      const items: CategoryRule[] = [];
      snap.forEach(docSnap => {
        items.push(docSnap.data() as CategoryRule);
      });
      return items;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colPath, userId);
      return [];
    }
  },

  async saveRule(userId: string, rule: CategoryRule): Promise<void> {
    await ensureSeeded(userId);
    const docPath = `users/${userId}/rules/${rule.id}`;
    try {
      await setDoc(doc(db, 'users', userId, 'rules', rule.id), rule);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, docPath, userId);
    }
  },

  async deleteRule(userId: string, ruleId: string): Promise<void> {
    await ensureSeeded(userId);
    const docPath = `users/${userId}/rules/${ruleId}`;
    try {
      await deleteDoc(doc(db, 'users', userId, 'rules', ruleId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, docPath, userId);
    }
  },

  // --- Budgets ---
  async getBudgets(userId: string): Promise<BudgetLimit[]> {
    await ensureSeeded(userId);
    const colPath = `users/${userId}/budgets`;
    try {
      const snap = await getDocs(collection(db, 'users', userId, 'budgets'));
      const limits: Omit<BudgetLimit, 'spent'>[] = [];
      snap.forEach(docSnap => {
        limits.push(docSnap.data() as Omit<BudgetLimit, 'spent'>);
      });

      // Recalculate spent totals on the fly using user transactions
      const txs = await this.getTransactions(userId);
      return limits.map(bl => {
        const totalSpent = txs
          .filter(tx => tx.category === bl.category)
          .reduce((sum, tx) => sum + tx.amount, 0);
        return {
          ...bl,
          spent: parseFloat(totalSpent.toFixed(2))
        } as BudgetLimit;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colPath, userId);
      return [];
    }
  },

  async saveBudget(userId: string, budget: Omit<BudgetLimit, 'spent'>): Promise<void> {
    await ensureSeeded(userId);
    const docPath = `users/${userId}/budgets/${budget.category}`;
    try {
      await setDoc(doc(db, 'users', userId, 'budgets', budget.category), budget);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, docPath, userId);
    }
  },

  // --- Scanned Emails ---
  async getMockEmails(userId: string): Promise<EmailMock[]> {
    await ensureSeeded(userId);
    const colPath = `users/${userId}/emails`;
    try {
      const snap = await getDocs(collection(db, 'users', userId, 'emails'));
      const items: EmailMock[] = [];
      snap.forEach(docSnap => {
        items.push(docSnap.data() as EmailMock);
      });
      return items;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colPath, userId);
      return [];
    }
  },

  async saveMockEmail(userId: string, email: EmailMock): Promise<void> {
    await ensureSeeded(userId);
    const docPath = `users/${userId}/emails/${email.id}`;
    try {
      await setDoc(doc(db, 'users', userId, 'emails', email.id), email);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, docPath, userId);
    }
  }
};
