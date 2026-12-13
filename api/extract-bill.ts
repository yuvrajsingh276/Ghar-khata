import { GoogleGenAI, Type } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(data: unknown): void;
}

type RecordCategory = 'bills' | 'insurance' | 'warranties' | 'property' | 'expenses';

interface BillLineItem {
  name: string;
  qty: number;
  price: number;
  amount: number;
}

interface ExtractedBillData {
  itemName: string;
  category: RecordCategory;
  provider: string;
  amount: number;
  dueOrExpiryDate: string;
  consumerOrPolicyNo: string;
  helplineNumber: string;
  notes: string;
  confidence: number;
  subCategory?: string;
  isPaid?: boolean;
  items?: BillLineItem[];
}

const EXPENSE_KEYWORDS =
  /\b(restaurant|rasoi|dhaba|cafe|coffee|dining|food|supermart|grocery|kirana|bakery|sweets|pizza|burger|zomato|swiggy|canteen|bistro)\b/i;

const EXTRACTION_PROMPT =
  'Extract all household bill, warranty, insurance, or daily expense receipt details from this Indian document. Return clean structured JSON with keys: itemName (string, e.g. "Royal Punjabi Rasoi" or "JVVNL Electricity Bill"), category (one of: bills, warranties, insurance, property, expenses — use "expenses" for restaurant, cafe, grocery, supermarket, shopping, or daily cash/UPI receipts; use "bills" ONLY for recurring utility/telecom/rent bills), subCategory (short label like "Restaurant", "Grocery", "Shopping", "Medical", "Utility Bill", "Appliance Warranty"), isPaid (boolean: true if receipt says PAID / SETTLED / UPI / Cash paid), provider (string), amount (number: ONLY the final Net Payable / Grand Total / Total Payable amount after taxes and round-off, NEVER the Sub-Total or individual item prices), dueOrExpiryDate (YYYY-MM-DD if visible, otherwise a clear date string), consumerOrPolicyNo (string), helplineNumber (string), notes (short 1-line summary like payment mode or location, do NOT list all items inside notes), confidence (number from 0 to 100), items (array of purchased line items if this is an itemized receipt/invoice, each with { name: string, qty: number, price: number, amount: number }; empty array [] if not itemized).';

function normalizeExtractedData(
  parsed: Partial<ExtractedBillData>,
  fallbackName: string
): ExtractedBillData {
  const allowedCategories: RecordCategory[] = [
    'bills',
    'warranties',
    'insurance',
    'property',
    'expenses',
  ];
  let category: RecordCategory = allowedCategories.includes(parsed.category as RecordCategory)
    ? (parsed.category as RecordCategory)
    : 'bills';

  const combinedText = `${parsed.itemName || ''} ${parsed.provider || ''} ${parsed.subCategory || ''}`;
  if (category === 'bills' && EXPENSE_KEYWORDS.test(combinedText)) {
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
  groqApiKey: string,
  base64Data: string,
  mimeType: string,
  fileName: string
): Promise<ExtractedBillData | null> {
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqApiKey.trim()}`,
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
    return normalizeExtractedData(parsed, fileName);
  } catch (err) {
    console.warn('Groq Vision extraction failed:', err);
    return null;
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
    base64Data?: unknown;
    mimeType?: unknown;
    fileName?: unknown;
  } | null;

  const base64Data = typeof body?.base64Data === 'string' ? body.base64Data : '';
  const mimeType = typeof body?.mimeType === 'string' && body.mimeType ? body.mimeType : 'image/jpeg';
  const fileName = typeof body?.fileName === 'string' && body.fileName ? body.fileName : 'Document';

  if (!base64Data) {
    res.status(400).json({ error: 'Missing base64Data in request body.' });
    return;
  }

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const groqApiKey = process.env.GROQ_API_KEY?.trim();

  if (!geminiApiKey && !groqApiKey) {
    res.status(503).json({
      error: 'AI extraction is not configured on the server. Please enter bill details manually.',
    });
    return;
  }

  if (geminiApiKey) {
    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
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
          res.status(200).json(normalizeExtractedData(parsed, fileName));
          return;
        }
      } catch (err) {
        console.warn(`Gemini extraction failed on ${model}:`, err);
      }
    }
  }

  if (groqApiKey) {
    const groqResult = await extractWithGroqVision(groqApiKey, base64Data, mimeType, fileName);
    if (groqResult) {
      res.status(200).json(groqResult);
      return;
    }
  }

  res.status(502).json({
    error: 'AI extraction failed on all providers. Please enter the bill details manually.',
  });
}
