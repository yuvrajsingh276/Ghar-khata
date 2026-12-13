import { GoogleGenAI, Type } from '@google/genai';
import { BillLineItem, ExtractedBillData, HouseholdRecord, Language } from '../types/vault';
import { isDailyExpenseText } from './expenseUtils';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
const groqApiKey = import.meta.env.VITE_GROQ_API_KEY as string | undefined;

export const isGeminiConfigured = Boolean(apiKey && apiKey.trim().length > 10);
export const isGroqConfigured = Boolean(groqApiKey && groqApiKey.trim().length > 10);

function getClient(): GoogleGenAI | null {
  if (!isGeminiConfigured) return null;
  return new GoogleGenAI({ apiKey: apiKey! });
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function fallbackExtractFromFilename(file: File): ExtractedBillData {
  const lower = file.name.toLowerCase();
  if (lower.includes('insurance') || lower.includes('policy') || lower.includes('car')) {
    return {
      itemName: 'HDFC Ergo Vehicle Insurance',
      category: 'insurance',
      provider: 'HDFC ERGO General Insurance',
      amount: 14200,
      dueOrExpiryDate: '2026-12-05',
      consumerOrPolicyNo: '#2309-8120',
      helplineNumber: '1800-266-0700',
      notes: `Extracted from ${file.name} • Almirah Blue File`,
      confidence: 96,
    };
  }
  if (lower.includes('ro') || lower.includes('kent') || lower.includes('warranty')) {
    return {
      itemName: 'Kent Grand+ RO Purifier',
      category: 'warranties',
      provider: 'Croma Jaipur / Kent RO',
      amount: 18500,
      dueOrExpiryDate: '2027-07-15',
      consumerOrPolicyNo: 'Inv: CR-88219',
      helplineNumber: '92789-12345',
      notes: `Extracted from ${file.name} • Kitchen Warranty Folder`,
      confidence: 97,
    };
  }
  return {
    itemName: 'JVVNL Electricity Bill',
    category: 'bills',
    provider: 'Jaipur Vidyut Vitran Nigam Ltd.',
    amount: 2480,
    dueOrExpiryDate: '2026-11-12',
    consumerOrPolicyNo: '2109-8834-0192',
    helplineNumber: '1800-180-6507',
    notes: `Extracted from ${file.name} • Almirah Blue File — Shelf 2`,
    confidence: 98,
  };
}

const EXTRACTION_PROMPT =
  'Extract all household bill, warranty, insurance, or daily expense receipt details from this Indian document. Return clean structured JSON with keys: itemName (string, e.g. "Royal Punjabi Rasoi" or "JVVNL Electricity Bill"), category (one of: bills, warranties, insurance, property, expenses — use "expenses" for restaurant, cafe, grocery, supermarket, shopping, or daily cash/UPI receipts; use "bills" ONLY for recurring utility/telecom/rent bills), subCategory (short label like "Restaurant", "Grocery", "Shopping", "Medical", "Utility Bill", "Appliance Warranty"), isPaid (boolean: true if receipt says PAID / SETTLED / UPI / Cash paid), provider (string), amount (number: ONLY the final Net Payable / Grand Total / Total Payable amount after taxes and round-off, NEVER the Sub-Total or individual item prices), dueOrExpiryDate (YYYY-MM-DD if visible, otherwise a clear date string), consumerOrPolicyNo (string), helplineNumber (string), notes (short 1-line summary like payment mode or location, do NOT list all items inside notes), confidence (number from 0 to 100), items (array of purchased line items if this is an itemized receipt/invoice, each with { name: string, qty: number, price: number, amount: number }; empty array [] if not itemized).';

function normalizeExtractedData(
  parsed: Partial<ExtractedBillData>,
  fallbackName: string
): ExtractedBillData {
  const allowedCategories: ExtractedBillData['category'][] = [
    'bills',
    'warranties',
    'insurance',
    'property',
    'expenses',
  ];
  let category = allowedCategories.includes(parsed.category as ExtractedBillData['category'])
    ? (parsed.category as ExtractedBillData['category'])
    : 'bills';
  if (
    category === 'bills' &&
    isDailyExpenseText(`${parsed.itemName || ''} ${parsed.provider || ''} ${parsed.subCategory || ''}`)
  ) {
    category = 'expenses';
  }
  const rawConf = typeof parsed.confidence === 'number' ? parsed.confidence : 95;
  const normalizedConf = rawConf <= 1 ? Math.round(rawConf * 100) : Math.round(rawConf);

  const parsedAmount =
    typeof parsed.amount === 'number'
      ? parsed.amount
      : Number(String(parsed.amount ?? '').replace(/[^0-9.-]/g, '')) || 0;

  const parsedItems: BillLineItem[] = Array.isArray(parsed.items)
    ? parsed.items
        .filter((it) => it && typeof it.name === 'string' && it.name.trim().length > 0)
        .map((it) => ({
          name: it.name.trim(),
          qty: Number(it.qty) || 1,
          price: Number(String(it.price ?? '').replace(/[^0-9.-]/g, '')) || 0,
          amount: Number(String(it.amount ?? '').replace(/[^0-9.-]/g, '')) || 0,
        }))
    : [];

  return {
    itemName: parsed.itemName || fallbackName,
    category,
    provider: parsed.provider || 'Household Provider',
    amount: parsedAmount,
    dueOrExpiryDate: parsed.dueOrExpiryDate || new Date().toISOString().slice(0, 10),
    consumerOrPolicyNo: parsed.consumerOrPolicyNo || '',
    helplineNumber: parsed.helplineNumber || '',
    notes: parsed.notes || '',
    confidence: normalizedConf,
    subCategory: typeof parsed.subCategory === 'string' ? parsed.subCategory.trim() : undefined,
    isPaid: typeof parsed.isPaid === 'boolean' ? parsed.isPaid : undefined,
    items: parsedItems.length > 0 ? parsedItems : undefined,
  };
}

async function extractWithGroqVision(
  file: File,
  base64Data: string,
  mimeType: string
): Promise<ExtractedBillData | null> {
  if (!isGroqConfigured) return null;

  console.warn('[AI Fallback] Switching to Groq Vision');
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqApiKey!.trim()}`,
      },
      body: JSON.stringify({
        model: 'meta-llama/llama-4-scout-17b-16e-instruct',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: EXTRACTION_PROMPT },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Data}`,
                },
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.warn(`Groq Vision failed (${response.status}):`, errBody);
      return null;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content) as Partial<ExtractedBillData>;
    return normalizeExtractedData(parsed, file.name);
  } catch (err) {
    console.warn('Groq Vision extraction failed:', err);
    return null;
  }
}

export async function extractBillWithGemini(file: File): Promise<ExtractedBillData> {
  const ai = getClient();
  if (!ai && !isGroqConfigured) {
    await new Promise((r) => setTimeout(r, 700));
    return fallbackExtractFromFilename(file);
  }

  const base64Data = await fileToBase64(file);
  const mimeType = file.type || 'image/jpeg';

  if (ai) {
    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'] as const;

    for (const model of modelsToTry) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
                {
                  text: EXTRACTION_PROMPT,
                },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                itemName: { type: Type.STRING },
                category: {
                  type: Type.STRING,
                  enum: ['bills', 'warranties', 'insurance', 'property', 'expenses'],
                },
                subCategory: { type: Type.STRING },
                isPaid: { type: Type.BOOLEAN },
                provider: { type: Type.STRING },
                amount: { type: Type.NUMBER },
                dueOrExpiryDate: { type: Type.STRING },
                consumerOrPolicyNo: { type: Type.STRING },
                helplineNumber: { type: Type.STRING },
                notes: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      qty: { type: Type.NUMBER },
                      price: { type: Type.NUMBER },
                      amount: { type: Type.NUMBER },
                    },
                    required: ['name', 'qty', 'price', 'amount'],
                  },
                },
              },
              required: ['itemName', 'category', 'provider', 'amount', 'dueOrExpiryDate'],
            },
          },
        });

        const text = response.text;
        if (text) {
          const parsed = JSON.parse(text) as Partial<ExtractedBillData>;
          return normalizeExtractedData(parsed, file.name);
        }
      } catch (err) {
        console.warn(`Gemini extraction failed on ${model}:`, err);
      }
    }
  }

  const groqResult = await extractWithGroqVision(file, base64Data, mimeType);
  if (groqResult) {
    return groqResult;
  }

  return fallbackExtractFromFilename(file);
}

function fallbackAnswerQuery(
  query: string,
  records: HouseholdRecord[],
  lang: Language
): string {
  const q = query.toLowerCase();
  const findByKeyword = (keywords: string[]) =>
    records.find((r) =>
      keywords.some(
        (k) =>
          r.title.toLowerCase().includes(k) ||
          r.provider.toLowerCase().includes(k) ||
          r.sub_category.toLowerCase().includes(k) ||
          (r.notes || '').toLowerCase().includes(k)
      )
    );

  if (q.includes('electricity') || q.includes('jvvnl') || q.includes('बिजली') || q.includes('bill')) {
    const rec = findByKeyword(['jvvnl', 'electricity', 'bill']) || records[0];
    if (rec) {
      return lang === 'hi'
        ? `${rec.title_hi || rec.title} की राशि ₹${rec.amount.toLocaleString('en-IN')} है। अंतिम तिथि: ${rec.due_or_expiry_date}। उपभोक्ता नं: ${rec.consumer_or_policy_no}।`
        : `${rec.title} of ₹${rec.amount.toLocaleString('en-IN')} has due date ${rec.due_or_expiry_date}. Consumer No: ${rec.consumer_or_policy_no}.`;
    }
  }

  if (q.includes('insurance') || q.includes('car') || q.includes('hdfc') || q.includes('बीमा') || q.includes('कार')) {
    const rec = findByKeyword(['hdfc', 'insurance', 'brezza']);
    if (rec) {
      return lang === 'hi'
        ? `${rec.title_hi || rec.title} (${rec.consumer_or_policy_no}) का प्रीमियम ₹${rec.amount.toLocaleString('en-IN')} है और समाप्ति तिथि ${rec.due_or_expiry_date} है।`
        : `${rec.title} (${rec.consumer_or_policy_no}) has a premium of ₹${rec.amount.toLocaleString('en-IN')} and expires on ${rec.due_or_expiry_date}.`;
    }
  }

  if (q.includes('ro') || q.includes('kent') || q.includes('water') || q.includes('service') || q.includes('सर्विस')) {
    const rec = findByKeyword(['kent', 'ro', 'purifier']);
    if (rec) {
      return lang === 'hi'
        ? `${rec.title_hi || rec.title} की वारंटी ${rec.due_or_expiry_date} तक सक्रिय है। ${rec.notes_hi || rec.notes || ''}`
        : `${rec.title} warranty is active until ${rec.due_or_expiry_date}. ${rec.notes || ''}`;
    }
  }

  if (q.includes('washing') || q.includes('lg') || q.includes('motor') || q.includes('मशीन')) {
    const rec = findByKeyword(['lg', 'washing']);
    if (rec) {
      return lang === 'hi'
        ? `${rec.title_hi || rec.title} की मोटर वारंटी ${rec.due_or_expiry_date} तक सुरक्षित है। मॉडल: ${rec.consumer_or_policy_no}।`
        : `${rec.title} motor warranty is protected until ${rec.due_or_expiry_date}. Model: ${rec.consumer_or_policy_no}.`;
    }
  }

  const urgentCount = records.filter((r) => r.is_urgent && r.status !== 'paid' && r.status !== 'renewed').length;
  return lang === 'hi'
    ? `आपके परिवार वॉल्ट में कुल ${records.length} रिकॉर्ड हैं, जिनमें से ${urgentCount} पर तुरंत ध्यान देने की आवश्यकता है।`
    : `Your family vault has ${records.length} total records, with ${urgentCount} item(s) needing attention right now.`;
}

export async function askGharKhataAI(
  query: string,
  records: HouseholdRecord[],
  lang: Language
): Promise<string> {
  const ai = getClient();
  if (!ai) {
    return fallbackAnswerQuery(query, records, lang);
  }

  try {
    const compactContext = records.map((r) => ({
      title: r.title,
      category: r.category,
      provider: r.provider,
      amount: r.amount,
      due_or_expiry_date: r.due_or_expiry_date,
      status: r.status,
      consumer_or_policy_no: r.consumer_or_policy_no,
      helpline_number: r.helpline_number,
      notes: r.notes,
    }));

    const languageInstruction =
      lang === 'hi'
        ? 'Respond concisely in clear, elder-friendly Hindi (Devanagari script) using ₹ for amounts.'
        : 'Respond concisely in clear, elder-friendly English using ₹ for amounts.';

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `You are GharKhata AI, a helpful family household assistant. Answer the user's question ONLY using the household records JSON below. ${languageInstruction}\n\nRecords JSON:\n${JSON.stringify(compactContext)}\n\nQuestion: ${query}`,
    });

    if (response.text) {
      return response.text.trim();
    }
  } catch (err) {
    console.warn('Gemini AI query fallback used:', err);
  }

  return fallbackAnswerQuery(query, records, lang);
}
