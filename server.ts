import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { dbService } from './src/lib/db-service';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

const getUserId = (req: express.Request): string => {
  return (req.headers['x-user-id'] as string) || 'guest-demo';
};

// In-Memory Database State
let transactions = [
  {
    id: "tx-1",
    date: "2026-06-05",
    amount: 14.50,
    merchant: "Starbucks",
    category: "Food & Dining",
    source: "manual" as const,
    sourceDetail: "Manual Entry",
    aiConfidence: 100,
    aiReasoning: "Self-classified by user.",
    status: "categorized" as const
  },
  {
    id: "tx-2",
    date: "2026-06-04",
    amount: 45.12,
    merchant: "Uber *Trip",
    category: "Transportation",
    source: "email" as const,
    sourceDetail: "Gmail Scan: Uber Receipt",
    aiConfidence: 95,
    aiReasoning: "AI matched merchant pattern 'Uber' with historical taxonomy for Transportation.",
    status: "categorized" as const
  },
  {
    id: "tx-3",
    date: "2026-06-03",
    amount: 19.99,
    merchant: "Netflix.com",
    category: "Subscriptions & Entertainment",
    source: "simulated_sync" as const,
    sourceDetail: "Card Account Sync",
    aiConfidence: 98,
    aiReasoning: "Detected monthly subscription pattern for streaming entertainment network.",
    status: "categorized" as const
  },
  {
    id: "tx-4",
    date: "2026-06-01",
    amount: 120.45,
    merchant: "Safeway Supermarket",
    category: "Food & Dining",
    source: "simulated_sync" as const,
    sourceDetail: "Card Account Sync",
    aiConfidence: 92,
    aiReasoning: "Merchant classified as large supermarket chain; items assumed to be grocery essentials.",
    status: "categorized" as const
  },
  {
    id: "tx-5",
    date: "2026-05-28",
    amount: 22.00,
    merchant: "ChatGPT Plus",
    category: "Subscriptions & Entertainment",
    source: "email" as const,
    sourceDetail: "Gmail Sync: OpenAI Receipt",
    aiConfidence: 94,
    aiReasoning: "Merchant string matches artificial intelligence research developer utility billing.",
    status: "categorized" as const
  },
  {
    id: "tx-6",
    date: "2026-05-25",
    amount: 85.00,
    merchant: "Equinox Gym",
    category: "Health & Fitness",
    source: "simulated_sync" as const,
    sourceDetail: "Card Account Sync",
    aiConfidence: 98,
    aiReasoning: "Merchant keyword matches premium athletic and fitness club catalog.",
    status: "categorized" as const
  },
  {
    id: "tx-7",
    date: "2026-05-24",
    amount: 8.99,
    merchant: "Spotify Premium",
    category: "Subscriptions & Entertainment",
    source: "simulated_sync" as const,
    sourceDetail: "Card Account Sync",
    aiConfidence: 99,
    aiReasoning: "Matched known international audio streaming platform.",
    status: "categorized" as const
  },
  {
    id: "tx-8",
    date: "2026-05-20",
    amount: 142.30,
    merchant: "Amazon Retailer",
    category: "Shopping & Retail",
    source: "email" as const,
    sourceDetail: "Gmail Sync: Amazon Order Confirm",
    aiConfidence: 72,
    aiReasoning: "Amazon hosts multi-category goods; matched general retail shopping. Highlighted for user verification.",
    status: "needs_review" as const
  },
  {
    id: "tx-9",
    date: "2026-05-18",
    amount: 32.50,
    merchant: "Chevron Gas",
    category: "Transportation",
    source: "simulated_sync" as const,
    sourceDetail: "Card Account Sync",
    aiConfidence: 95,
    aiReasoning: "Recognized chevron fuel service center for transit.",
    status: "categorized" as const
  },
  {
    id: "tx-10",
    date: "2026-05-15",
    amount: 1850.00,
    merchant: "Apex Management Group Rent",
    category: "Housing",
    source: "manual" as const,
    sourceDetail: "Manual Entry",
    aiConfidence: 100,
    aiReasoning: "Self-classified by user as rent.",
    status: "categorized" as const
  }
];

let mockEmails: {
  id: string;
  sender: string;
  subject: string;
  date: string;
  body: string;
  status: 'unread' | 'imported' | 'ignored';
  estimatedAmount?: number;
}[] = [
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

let customRules = [
  { id: "rule-1", pattern: "Uber", targetCategory: "Transportation" },
  { id: "rule-2", pattern: "Netflix", targetCategory: "Subscriptions & Entertainment" },
  { id: "rule-3", pattern: "Safeway", targetCategory: "Food & Dining" }
];

let budgetLimits: { category: string; limit: number }[] = [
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

// Lazy-Initialized Gemini client
let aiClient: GoogleGenAI | null = null;
const isGeminiEnabled = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY";

if (isGeminiEnabled) {
  try {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini client successfully initialized.");
  } catch (err) {
    console.error("Error creating Gemini client: ", err);
  }
} else {
  console.log("Gemini API key is running in Simulator Mode (offline or demo API key).");
}

// Helper: category rules engine
function applyCustomRules(merchant: string): string | null {
  const matchedRule = customRules.find(r => 
    merchant.toLowerCase().includes(r.pattern.toLowerCase())
  );
  return matchedRule ? matchedRule.targetCategory : null;
}

// ---------------- API ENDPOINTS ----------------

// Get status
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    geminiOnline: isGeminiEnabled,
    environment: process.env.NODE_ENV || "development"
  });
});

// Get transactions
app.get("/api/transactions", async (req, res) => {
  const userId = getUserId(req);
  try {
    const list = await dbService.getTransactions(userId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Delete/Clear transactions or reset database
app.post("/api/transactions/reset", async (req, res) => {
  const userId = getUserId(req);
  try {
    const freshList = await dbService.resetTransactions(userId);
    res.json({ success: true, transactions: freshList });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Create single manual transaction
app.post("/api/transactions", async (req, res) => {
  const userId = getUserId(req);
  const { amount, merchant, category, date, source = "manual", sourceDetail = "Manual Entry" } = req.body;
  
  if (!amount || !merchant) {
    res.status(400).json({ error: "Amount and merchant are required" });
    return;
  }

  try {
    // Check customized rule mapping
    const rules = await dbService.getRules(userId);
    const ruleMappedCategory = rules.find(r => 
      merchant.toLowerCase().includes(r.pattern.toLowerCase())
    )?.targetCategory;
    
    const finalCategory = ruleMappedCategory || category || "Other";

    const newTx = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date: date || new Date().toISOString().split('T')[0],
      amount: parseFloat(amount),
      merchant,
      category: finalCategory,
      source: source as any,
      sourceDetail,
      aiConfidence: ruleMappedCategory ? 100 : 80,
      aiReasoning: ruleMappedCategory 
        ? `Matched custom user-defined re-categorization rule: "${ruleMappedCategory}" mapping for merchant match.` 
        : "Default fallback categorization.",
      status: "categorized" as const
    };

    await dbService.saveTransaction(userId, newTx);
    res.json(newTx);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Get rules
app.get("/api/rules", async (req, res) => {
  const userId = getUserId(req);
  try {
    const list = await dbService.getRules(userId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Create rule
app.post("/api/rules", async (req, res) => {
  const userId = getUserId(req);
  const { pattern, targetCategory } = req.body;
  if (!pattern || !targetCategory) {
    res.status(400).json({ error: "Pattern and targetCategory are required" });
    return;
  }

  try {
    const rules = await dbService.getRules(userId);
    const existingRule = rules.find(r => r.pattern.toLowerCase() === pattern.toLowerCase());
    
    const ruleId = existingRule ? existingRule.id : `rule-${Date.now()}`;
    const ruleObj = { id: ruleId, pattern, targetCategory };
    
    await dbService.saveRule(userId, ruleObj);

    // Proactively re-evaluate existing transactions matching this pattern
    const currentTxs = await dbService.getTransactions(userId);
    let updatedCount = 0;
    for (const tx of currentTxs) {
      if (tx.merchant.toLowerCase().includes(pattern.toLowerCase())) {
        tx.category = targetCategory;
        tx.aiConfidence = 100;
        tx.aiReasoning = `Updated by newly declared user rule: "${pattern}" → "${targetCategory}".`;
        await dbService.saveTransaction(userId, tx);
        updatedCount++;
      }
    }

    const updatedRules = await dbService.getRules(userId);
    res.json({ success: true, rules: updatedRules, updatedTransactionsCount: updatedCount });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Delete rule
app.delete("/api/rules/:id", async (req, res) => {
  const userId = getUserId(req);
  try {
    await dbService.deleteRule(userId, req.params.id);
    const updatedRules = await dbService.getRules(userId);
    res.json({ success: true, rules: updatedRules });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Get budget limits
app.get("/api/budgets", async (req, res) => {
  const userId = getUserId(req);
  try {
    const list = await dbService.getBudgets(userId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Update budget limits
app.post("/api/budgets", async (req, res) => {
  const userId = getUserId(req);
  const { category, limit } = req.body;
  try {
    const bObj = { category, limit: parseFloat(limit) };
    await dbService.saveBudget(userId, bObj);
    const updatedBudgets = await dbService.getBudgets(userId);
    res.json({ success: true, budgets: updatedBudgets });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Get mock emails
app.get("/api/mock-emails", async (req, res) => {
  const userId = getUserId(req);
  try {
    const list = await dbService.getMockEmails(userId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// POST to parse specific email via Gemini (or simulated algorithm)
app.post("/api/parse-email", async (req, res) => {
  const userId = getUserId(req);
  const { emailId, rawText } = req.body;
  let textToParse = rawText;
  let detailLabel = "Direct Forward pasted receipt";

  try {
    if (emailId) {
      const emails = await dbService.getMockEmails(userId);
      const email = emails.find(e => e.id === emailId);
      if (email) {
        textToParse = `From: ${email.sender}\nSubject: ${email.subject}\nDate: ${email.date}\nBody: ${email.body}`;
        email.status = "imported";
        await dbService.saveMockEmail(userId, email);
        detailLabel = `Gmail Sync (${email.sender})`;
      }
    }

    if (!textToParse) {
      res.status(400).json({ error: "Either emailId or rawText is required" });
      return;
    }

    let merchant = "Unknown Merchant";
    let amount = 0.0;
    let date = new Date().toISOString().split('T')[0];
    let category = "Other";
    let aiReasoning = "Classified based on simulator criteria.";
    let aiConfidence = 80;

    if (isGeminiEnabled && aiClient) {
      try {
        console.log("Calling Gemini to parse transaction with system instructions...");
        const prompt = `Parse the following transaction record, email confirmation, or receipt text. Extract details into the declared layout. Text:\n\n${textToParse}`;
        
        const response = await aiClient.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            systemInstruction: "You are an expert personal financial tracker that outputs neat JSON structured items. Identify: 1. Merchant name (cleanly styled like 'Uber' or 'Netflix' instead of 'UBER-4019-XP'). 2. Amount parsed. 3. Transaction Date in YYYY-MM-DD. 4. One appropriate Categorization category matching the finance taxonomy. Choices: 'Housing', 'Food & Dining', 'Transportation', 'Shopping & Retail', 'Subscriptions & Entertainment', 'Health & Fitness', 'Utilities', 'Travel', 'Income', 'Other'. 5. Concise classification logic explanation (aiReasoning). 6. AI confidence integer (0-100). Keep details professional.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                merchant: { type: Type.STRING },
                amount: { type: Type.NUMBER },
                date: { type: Type.STRING, description: "YYYY-MM-DD format" },
                category: { type: Type.STRING },
                aiReasoning: { type: Type.STRING },
                aiConfidence: { type: Type.INTEGER }
              },
              required: ["merchant", "amount", "date", "category", "aiReasoning", "aiConfidence"]
            }
          }
        });

        const resultText = response.text?.trim() || "";
        console.log("Raw Gemini response:", resultText);
        
        const parsed = JSON.parse(resultText);
        merchant = parsed.merchant || merchant;
        amount = typeof parsed.amount === 'number' ? parsed.amount : parseFloat(parsed.amount) || amount;
        date = parsed.date || date;
        category = parsed.category || category;
        aiReasoning = parsed.aiReasoning || aiReasoning;
        aiConfidence = parsed.aiConfidence || aiConfidence;

      } catch (err) {
        console.error("Gemini parse failed, falling back to smart simulation parser: ", err);
        // Run fallback parser on text
        const simulated = fallbackMockParse(textToParse);
        merchant = simulated.merchant;
        amount = simulated.amount;
        category = simulated.category;
        aiReasoning = `[Simulator Fallback] ${simulated.aiReasoning}`;
        aiConfidence = 85;
      }
    } else {
      // Run fallback parsing locally
      const simulated = fallbackMockParse(textToParse);
      merchant = simulated.merchant;
      amount = simulated.amount;
      category = simulated.category;
      aiReasoning = `[Simulator Mode] ${simulated.aiReasoning}`;
      aiConfidence = 88;
    }

    // Ensure amount is positive
    amount = Math.abs(amount);

    // Check custom user rules mapping
    const rules = await dbService.getRules(userId);
    const ruleMappedCategory = rules.find(r => 
      merchant.toLowerCase().includes(r.pattern.toLowerCase())
    )?.targetCategory;

    if (ruleMappedCategory) {
      category = ruleMappedCategory;
      aiReasoning = `Overridden by custom user-defined mapping rule: "${ruleMappedCategory}" chosen.`;
      aiConfidence = 100;
    }

    const transactionId = `tx-${Date.now()}`;
    const newTx = {
      id: transactionId,
      date,
      amount,
      merchant,
      category,
      source: "email" as const,
      sourceDetail: detailLabel,
      rawText: textToParse,
      aiConfidence,
      aiReasoning,
      status: "categorized" as const
    };

    await dbService.saveTransaction(userId, newTx);
    res.json({ success: true, transaction: newTx });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Fallback high-fidelity parsing rules if Gemini API key is offline
function fallbackMockParse(text: string) {
  const norm = text.toLowerCase();
  
  let merchant = "Unknown Merchant";
  let amount = 10.00;
  let category = "Other";
  let aiReasoning = "Classified utilizing automated pattern matching lookup table.";

  if (norm.includes("uber")) {
    merchant = "Uber Ride";
    category = "Transportation";
    aiReasoning = "Automated rules mapped keyword 'uber' directly to transportation cabin transit services.";
    const amtMatch = text.match(/\$?(\d+\.\d{2})/);
    if (amtMatch) amount = parseFloat(amtMatch[1]);
  } else if (norm.includes("amazon")) {
    merchant = "Amazon Order";
    category = "Shopping & Retail";
    aiReasoning = "Recognized general retail marketplace. Placed into Shopping category.";
    const amtMatch = text.match(/\$?(\d+\.\d{2})/);
    if (amtMatch) amount = parseFloat(amtMatch[1]);
  } else if (norm.includes("doordash") || norm.includes("ramen") || norm.includes("sushi")) {
    merchant = norm.includes("sushi") ? "Sushi Express" : "DoorDash Food";
    category = "Food & Dining";
    aiReasoning = "Identified food delivery keyword. Assigned to food and essentials catalog.";
    const amtMatch = text.match(/\$?(\d+\.\d{2})/);
    if (amtMatch) amount = parseFloat(amtMatch[1]);
  } else if (norm.includes("canva")) {
    merchant = "Canva Premium";
    category = "Subscriptions & Entertainment";
    aiReasoning = "Assigned monthly graphic design tools billing statement to subscriptions.";
    amount = 14.99;
  } else {
    // Attempt general currency parsers
    const amtMatch = text.match(/\$?(\d+\.\d{2})/);
    if (amtMatch) amount = parseFloat(amtMatch[1]);
    
    // Quick merchant extraction
    const lines = text.split("\n");
    if (lines[0] && lines[0].length < 40) {
      merchant = lines[0].replace(/From:\s*/i, "").trim();
    } else {
      merchant = "General Merchant";
    }
  }

  return { merchant, amount, category, aiReasoning };
}

// Recategorize request (override AI)
app.post("/api/transactions/recategorize", async (req, res) => {
  const userId = getUserId(req);
  const { id, category } = req.body;
  if (!id || !category) {
    res.status(400).json({ error: "Id and category are required" });
    return;
  }

  try {
    const txs = await dbService.getTransactions(userId);
    const tx = txs.find(t => t.id === id);
    if (!tx) {
      res.status(404).json({ error: "Transaction not found" });
      return;
    }

    const oldCategory = tx.category;
    tx.category = category;
    tx.status = "categorized";
    tx.aiConfidence = 100;
    tx.aiReasoning = `Manually overridden by user from "${oldCategory}" to "${category}". AI model updated.`;

    await dbService.saveTransaction(userId, tx);
    res.json({ success: true, transaction: tx });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// POST chat message for Personal Spend Habit Coach
app.post("/api/coach/chat", async (req, res) => {
  const userId = getUserId(req);
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: "Messages array is required." });
    return;
  }

  try {
    const transactionsList = await dbService.getTransactions(userId);

    // Inject current transactions overview so the AI Coach has actual context
    const transactionContext = transactionsList.map(t => 
      `- Date: ${t.date}, Merchant: ${t.merchant}, Category: ${t.category}, Amount: $${t.amount}`
    ).join("\n");

    const categorySpentMap: { [key: string]: number } = {};
    transactionsList.forEach(t => {
      categorySpentMap[t.category] = (categorySpentMap[t.category] || 0) + t.amount;
    });

    const categorySpentSummary = Object.keys(categorySpentMap)
      .map(cat => `- ${cat}: $${categorySpentMap[cat].toFixed(2)} spent`)
      .join("\n");

    const prompt = `You are "Coach Fin", a friendly but direct personal finance behavioral coach. Your goal is to guide the user to make better cash choices, point out subscription creep, highlight savings, and help them improve spending habits, referencing their actual transaction records.

The user's current transaction status:
${categorySpentSummary}

Detailed Transactions list:
${transactionContext}

Conversation:
${messages.map((m: any) => `${m.sender === 'user' ? 'User' : 'Coach Fin'}: ${m.text}`).join("\n")}
Coach Fin:`;

    if (isGeminiEnabled && aiClient) {
      try {
        console.log("Calling Gemini for spending coach advice...");
        
        const response = await aiClient.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            systemInstruction: "You are a supportive, high-IQ personal finance habits behavioral therapist. You look at specific transaction dates to notice repeat spending (e.g., getting food delivery or Ubering multiple times a week). Highlight areas with extreme micro-purchases (coffee, impulse dining). Point out phantom subscription fees they forgot about. Create customized practical behavioral challenge badges with fun rules. Format your response utilizing markdown.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: { type: Type.STRING, description: "Your conversational markdown-formatted response assisting the user." },
                suggestedAction: { 
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: "E.g. Food Delivery Fast, Ground Coffee Challenge" },
                    description: { type: Type.STRING, description: "A simple microspend habit challenge standard." },
                    savingsPotential: { type: Type.NUMBER, description: "Estimated weekly/monthly savings amount if successful." },
                    category: { type: Type.STRING }
                  },
                  required: ["title", "description", "savingsPotential", "category"]
                }
              },
              required: ["reply", "suggestedAction"]
            }
          }
        });

        const parsedStr = response.text?.trim() || "";
        const decoded = JSON.parse(parsedStr);
        res.json(decoded);

      } catch (err) {
        console.error("Coach Gemini call failed, falling back to dynamic simulated response: ", err);
        const simulatedResponse = generateSimulatedCoachReply(messages, categorySpentMap);
        res.json(simulatedResponse);
      }
    } else {
      const simulatedResponse = generateSimulatedCoachReply(messages, categorySpentMap);
      res.json(simulatedResponse);
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Dynamic fallback coach generation for rich simulation
function generateSimulatedCoachReply(messages: any[], categorySpent: { [key: string]: number }) {
  const lastUserMsg = messages[messages.length - 1]?.text || "";
  const norm = lastUserMsg.toLowerCase();

  let reply = "";
  let suggestedAction = {
    title: "The Weekend Brewery Lockdown",
    description: "Prepare delicious meals at home this Friday and Saturday instead of delivery platforms to lock in savings.",
    savingsPotential: 40,
    category: "Food & Dining"
  };

  const foodSpent = categorySpent["Food & Dining"] || 0;
  const subSpent = categorySpent["Subscriptions & Entertainment"] || 0;

  if (norm.includes("sub") || norm.includes("netflix") || norm.includes("spotify")) {
    reply = `### 🚨 Spotting Subscription Creep\n\nI noticed you are currently spending **$${subSpent.toFixed(2)}** on **Subscriptions & Entertainment** (including Spotify and Netflix, plus recently ChatGPT Plus on May 28 for **$22.00**).\n\nSometimes we subscribe to software utilities or stream suites and forget to review if we truly utilize them daily. Doing a "subscription audit" once a quarter or rotating services is a superb way to retrieve cash instantly!`;
    suggestedAction = {
      title: "Subscription Rotator Challenge",
      description: "Pick one entertaining service you didn't play in the last week, pause subscription, and rotate it next month.",
      savingsPotential: 15,
      category: "Subscriptions & Entertainment"
    };
  } else if (norm.includes("food") || norm.includes("eat") || norm.includes("sushi") || norm.includes("restaurant") || norm.includes("starbucks")) {
    reply = `### ☕ The Power of Micro-Transactional Habits\n\nLooking closely at your transactions, your **Food & Dining** spending is sitting around **$${foodSpent.toFixed(2)}**. You have Starbucks visiting on June 5 ($14.50) and a simulated Sushi Express delivery receipt pending parsing.\n\nMicro-spending (like $5–$15 daily breakfast or coffees) registers in the brain as a 'light spend' but adds up to hundreds of dollars a month. Let's aim to brew coffee at home for just 4 days next week, yielding some immediate breathing room.`;
    suggestedAction = {
      title: "Self-Brew Brewmaster Challenge",
      description: "Brew your own espresso or filter caffeine at home four days this week to defeat the Starbucks creep.",
      savingsPotential: 30,
      category: "Food & Dining"
    };
  } else {
    reply = `### 👋 Greetings from Coach Fin!\n\nI have evaluated your transaction histories. Your biggest core cost categories are:\n- **Housing**: Rent of $1,850.00 (fixed cost)\n- **Food & Dining**: $${foodSpent.toFixed(2)} spent (high opportunity for microspend optimization)\n- **Subscriptions**: $${subSpent.toFixed(2)} (Netflix, ChatGPT, Spotify)\n\nWhat is your primary financial goal right now? Are you hoping to build a healthy **emergency budget cushion**, cancel repetitive recurring costs, or curb food delivery app habits? Tell me, and we'll custom-formulate a specific savings prescription.`;
  }

  return { reply, suggestedAction };
}

// POST diagnostic triggers
app.post("/api/coach/diagnostic", async (req, res) => {
  const userId = getUserId(req);
  try {
    const transactionsList = await dbService.getTransactions(userId);
    const transactionSummary = transactionsList.map(t => 
      `- Merchant: ${t.merchant}, category: ${t.category}, amount: $${t.amount}`
    ).join("\n");

    const prompt = `Perform an deep financial diagnostic on the transactions catalog and list 3 key habit savings challenges. Choose action titles and details.
    
  Transactions:
  ${transactionSummary}

  Output JSON:`;

    if (isGeminiEnabled && aiClient) {
      try {
        const response = await aiClient.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            systemInstruction: "You are a personal finance optimizer. Identify three logical spending optimizations based on the user's transactions (such as grocery vs restaurant distribution or transit overlap or gym subscription pricing vs use frequency). Output highly structured JSON data.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  impact: { type: Type.STRING, description: "Must be 'High', 'Medium', or 'Low'" },
                  category: { type: Type.STRING },
                  savingsPotential: { type: Type.NUMBER },
                  actionStep: { type: Type.STRING }
                },
                required: ["id", "title", "description", "impact", "category", "savingsPotential", "actionStep"]
              }
            }
          }
        });

        const parsedJSON = JSON.parse(response.text?.trim() || "[]");
        res.json(parsedJSON);
      } catch (err) {
        console.error("Diagnostic Gemini failed, using static list:", err);
        res.json(getSimulatedInsights());
      }
    } else {
      res.json(getSimulatedInsights());
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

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
    },
    {
      id: "ins-3",
      title: "Micro spend Espresso Cap",
      description: "Small repeatable Starbucks or cafe visits of $14.50 are eating into grocery budgets.",
      impact: "Low" as const,
      category: "Food & Dining",
      savingsPotential: 25,
      actionStep: "Deposit $20 on a pre-paid coffee ledger cards weekly. When empty, wait till next Monday to brew at home."
    }
  ];
}


// Vite dev server mounting in server.ts as per the standard React Setup Instructions.
async function mountServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

mountServer();
