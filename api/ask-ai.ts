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

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `You are GharKhata AI, a helpful family household assistant. Answer the user's question ONLY using the household records JSON below. ${languageInstruction}\n\nRecords JSON:\n${JSON.stringify(records)}\n\nQuestion: ${query}`,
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
