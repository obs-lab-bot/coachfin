export interface GmailMessage {
  id: string;
  sender: string;
  subject: string;
  date: string;
  snippet: string;
  body: string;
  estimatedAmount?: number;
  status: 'unread' | 'imported' | 'ignored';
}

function base64urlDecode(str: string): string {
  try {
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    return decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
  } catch (err) {
    try {
      return atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    } catch {
      return str;
    }
  }
}

// Recursively find plain text body part in Gmail payload
function extractBodyText(payload: any): string {
  if (!payload) return "";
  
  if (payload.mimeType === 'text/plain' && payload.body && payload.body.data) {
    return base64urlDecode(payload.body.data);
  }
  
  if (payload.parts && Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      const text = extractBodyText(part);
      if (text) return text;
    }
  }
  
  return "";
}

// Fetch list of messages
export async function listRecentGmailMessages(accessToken: string, queryOpts = ''): Promise<GmailMessage[]> {
  try {
    // Search query focusing on financial transaction triggers (credit cards, buying stuff, Cred, PhonePe, GPay, banks, bills)
    const baseQuery = 'subject:(bill OR receipt OR payment OR invoice OR statement OR confirmed OR "transaction alert" OR "debited" OR "spent" OR "credited" OR "UPI transaction" OR "Swiggy" OR "Zomato" OR "Zepto" OR "Blinkit") OR from:(no-reply@paytm.com OR receipts@uber.com OR doordash.com OR cred.club OR phonepe.com OR "google pay" OR "gpay" OR amazon.com OR swiggy.in OR swiggy.com OR zomato.com OR zeptonow.com OR blinkit.com)';
    const q = encodeURIComponent(queryOpts ? `${baseQuery} ${queryOpts}` : baseQuery);
    
    const listRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=12&q=${q}`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    
    if (!listRes.ok) {
      const errorText = await listRes.text();
      throw new Error(`Gmail API List failed: ${errorText}`);
    }
    
    const listData = await listRes.json();
    if (!listData.messages || listData.messages.length === 0) {
      return [];
    }
    
    // Fetch detail for each message in parallel
    const detailPromises = listData.messages.map(async (msg: any) => {
      try {
        const msgRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        if (!msgRes.ok) return null;
        
        const detail = await msgRes.json();
        
        // Extract headers
        const headers = detail.payload?.headers || [];
        const subject = headers.find((h: any) => h.name.toLowerCase() === 'subject')?.value || '(No Subject)';
        const sender = headers.find((h: any) => h.name.toLowerCase() === 'from')?.value || 'Unknown Sender';
        const rawDate = headers.find((h: any) => h.name.toLowerCase() === 'date')?.value || '';
        
        // Format date cleanly
        let formattedDate = new Date().toISOString().split('T')[0];
        try {
          if (rawDate) {
            const dateObj = new Date(rawDate);
            if (!isNaN(dateObj.getTime())) {
              formattedDate = dateObj.toISOString().split('T')[0];
            }
          }
        } catch {}
        
        const bodyContent = extractBodyText(detail.payload) || detail.snippet || "";
        
        // Run smart regex in the browser to estimate currency amount
        let estimatedAmount: number | undefined;
        // Search for currency triggers: $12.34, Rs. 500, INR 1200, 4,500.00, ₹ 200
        const moneyRegexes = [
          /\$?(\d{1,3}(?:,\d{3})*(?:\.\d{2}))/, // $124.50
          /(?:rs\.?|inr|₹)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i, // Rs. 500 or ₹200
          /charged\s+\$?(\d{1,3}(?:,\d{3})*(?:\.\d{2}))/i,
          /total:\s*\$?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i
        ];
        
        for (const regex of moneyRegexes) {
          const match = subject.match(regex) || bodyContent.match(regex);
          if (match && match[1]) {
            const cleanedVal = match[1].replace(/,/g, '');
            const parsedVal = parseFloat(cleanedVal);
            if (!isNaN(parsedVal) && parsedVal > 0) {
              estimatedAmount = parseFloat(parsedVal.toFixed(2));
              break;
            }
          }
        }
        
        return {
          id: msg.id,
          sender,
          subject,
          date: formattedDate,
          snippet: detail.snippet || "",
          body: bodyContent,
          estimatedAmount,
          status: 'unread' as const
        };
      } catch (err) {
        console.error(`Failed to load Gmail message detail for ID ${msg.id}:`, err);
        return null;
      }
    });
    
    const results = await Promise.all(detailPromises);
    return results.filter((r): r is GmailMessage => r !== null);
  } catch (error) {
    console.error('Error in listRecentGmailMessages helper:', error);
    throw error;
  }
}
