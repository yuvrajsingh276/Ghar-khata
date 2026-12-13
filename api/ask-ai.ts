import { GoogleGenAI } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(data: unknown): void;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
    query?: unknown;
    records?: unknown;
    lang?: unknown;
  } | null;

  const query = typeof body?.query === 'string' ? body.query.trim() : '';
  const records = Array.isArray(body?.records) ? body.records : [];
  const lang = body?.lang === 'hi' ? 'hi' : 'en';

  if (!query) {
    res.status(400).json({ error: 'Missing query' });
    return;
  }

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiApiKey) {
    res.status(503).json({ error: 'AI assistant is not configured on the server.' });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const languageInstruction =
      lang === 'hi'
        ? 'Respond concisely in clear, elder-friendly Hindi (Devanagari script) using ₹ for amounts.'
        : 'Respond concisely in clear, elder-friendly English using ₹ for amounts.';

    const appGuide =
      'Ghar Khata App Guide: Users create a zero-login Family Vault (#GHAR-XXXXX), scan bills/warranties/insurance via "+ Scan New Bill (AI)" (which compresses images and extracts structured items), track restaurant/grocery receipts separately in "Daily Expenses", view important docs in "All Records", and share via QR/Magic Link. To activate WhatsApp expiry alerts: copy "join twilio-trial" (or click Open WhatsApp) and send it once to +1 737 250 8034 on WhatsApp, save a 10-digit WhatsApp number in Onboarding or Settings, and click "Send Test WhatsApp Alert".';

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `You are Ghar Khata AI, a friendly family household assistant. Answer questions about the user's household records OR how to use Ghar Khata features (including WhatsApp alert activation) using the App Guide and Vault Records below. NEVER mention "JSON", "array", "data provided", or technical terms. If no matching bill or record exists in the vault, simply say "No matching bill or record was found in your Ghar Khata vault." (or in Hindi: "आपके घरखाता वॉल्ट में इस नाम से कोई बिल या रिकॉर्ड नहीं मिला।"). ${languageInstruction}\n\n${appGuide}\n\nVault Records:\n${JSON.stringify(records)}\n\nQuestion: ${query}`,
    });

    if (response.text) {
      res.status(200).json({ answer: response.text.trim() });
      return;
    }

    res.status(502).json({ error: 'Empty response from AI provider.' });
  } catch (err) {
    console.warn('Gemini AI query failed:', err);
    res.status(502).json({ error: 'AI query failed.' });
  }
}
