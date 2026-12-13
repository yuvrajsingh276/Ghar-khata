import { ExtractedBillData, HouseholdRecord, Language } from '../types/vault';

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

export async function extractBillWithGemini(file: File): Promise<ExtractedBillData> {
  const base64Data = await fileToBase64(file);
  const mimeType = file.type || 'image/jpeg';

  const response = await fetch('/api/extract-bill', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      base64Data,
      mimeType,
      fileName: file.name,
    }),
  });

  if (!response.ok) {
    let message = 'AI extraction failed. Please enter the bill details manually.';
    try {
      const errJson = (await response.json()) as { error?: string };
      if (errJson?.error) message = errJson.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return (await response.json()) as ExtractedBillData;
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

    const response = await fetch('/api/ask-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, records: compactContext, lang }),
    });

    if (response.ok) {
      const data = (await response.json()) as { answer?: string };
      if (data.answer) return data.answer;
    }
  } catch (err) {
    console.warn('AI query fallback used:', err);
  }

  return fallbackAnswerQuery(query, records, lang);
}
