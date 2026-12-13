import { createClient } from '@supabase/supabase-js';

interface ApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(data: unknown): void;
}

function normalizeToTwilioWhatsapp(rawPhone: string): string | null {
  let digits = rawPhone.replace(/[\s+\-()]/g, '').replace(/\D/g, '');
  digits = digits.replace(/^0+/, '');
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  if (digits.length < 11) {
    return null;
  }
  return `whatsapp:+${digits}`;
}

async function sendTwilioWhatsappMessage(params: {
  accountSid: string;
  authToken: string;
  from: string;
  to: string;
  body: string;
}): Promise<{ ok: boolean; sid?: string; error?: string }> {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    params.accountSid
  )}/Messages.json`;

  const auth = btoa(`${params.accountSid}:${params.authToken}`);
  const formBody = new URLSearchParams({
    From: params.from,
    To: params.to,
    Body: params.body,
  });

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBody.toString(),
  });

  if (!resp.ok) {
    const errJson = (await resp.json().catch(() => ({}))) as { message?: string };
    return {
      ok: false,
      error: errJson.message
        ? `Twilio error (${resp.status}): ${errJson.message}`
        : `Twilio error (${resp.status})`,
    };
  }

  const data = (await resp.json().catch(() => ({}))) as { sid?: string };
  return { ok: true, sid: data.sid };
}

function formatReminderMessage(params: {
  familyName: string;
  itemTitle: string;
  expiryDate: string;
  amount: number;
}): string {
  const amountLine =
    params.amount > 0 ? `\nAmount: ₹${Number(params.amount).toLocaleString('en-IN')}` : '';
  return (
    `🔔 *Ghar Khata Smart Reminder*\n\n` +
    `Hello *${params.familyName}*,\n` +
    `Your *${params.itemTitle}* is due/expiring on *${params.expiryDate}*.${amountLine}\n\n` +
    `Open your Ghar Khata Family Vault to review or mark it as paid.`
  );
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const whatsappFrom = process.env.TWILIO_WHATSAPP_FROM?.trim() || 'whatsapp:+17372508034';

  if (!accountSid || !authToken) {
    res.status(503).json({
      error: 'Twilio WhatsApp Sandbox is not configured on the server.',
    });
    return;
  }

  // Mode A: Instant Demo / Test Alert (POST)
  if (req.method === 'POST') {
    interface SendWhatsappBody {
      phone?: unknown;
      familyName?: unknown;
      itemTitle?: unknown;
      expiryDate?: unknown;
      amount?: unknown;
    }

    let body: SendWhatsappBody | null = null;
    try {
      const parsed = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      body = (parsed && typeof parsed === 'object' ? parsed : null) as SendWhatsappBody | null;
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }

    const parsedBody = body ?? {};
    const phone = typeof parsedBody.phone === 'string' ? parsedBody.phone : '';
    const toWhatsapp = normalizeToTwilioWhatsapp(phone);
    if (!toWhatsapp) {
      res.status(400).json({ error: 'Please provide a valid 10-digit WhatsApp number.' });
      return;
    }

    const familyName =
      typeof parsedBody.familyName === 'string' && parsedBody.familyName.trim()
        ? parsedBody.familyName.trim()
        : 'Family Vault';
    const itemTitle =
      typeof parsedBody.itemTitle === 'string' && parsedBody.itemTitle.trim()
        ? parsedBody.itemTitle.trim()
        : 'Upcoming Bill / Policy';
    const expiryDate =
      typeof parsedBody.expiryDate === 'string' && parsedBody.expiryDate.trim()
        ? parsedBody.expiryDate.trim()
        : new Date().toISOString().slice(0, 10);
    const amount = Number(parsedBody.amount) || 0;

    const message = formatReminderMessage({ familyName, itemTitle, expiryDate, amount });
    const result = await sendTwilioWhatsappMessage({
      accountSid,
      authToken,
      from: whatsappFrom,
      to: toWhatsapp,
      body: message,
    });

    if (!result.ok) {
      res.status(502).json({ error: result.error || 'Failed to send WhatsApp message.' });
      return;
    }

    res.status(200).json({ ok: true, to: toWhatsapp, sid: result.sid });
    return;
  }

  // Mode B: Scheduled Daily 7-Day Check (GET with CRON_SECRET authorization)
  if (req.method === 'GET') {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = req.headers?.authorization;
    const bearer = Array.isArray(authHeader) ? authHeader[0] : authHeader;

    if (cronSecret && bearer !== `Bearer ${cronSecret}`) {
      res.status(401).json({ error: 'Unauthorized cron request.' });
      return;
    }

    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim();
    const supabaseKey = (
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
    )?.trim();

    if (!supabaseUrl || !supabaseKey) {
      res.status(503).json({ error: 'Supabase is not configured on the server.' });
      return;
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const next7 = new Date(today);
    next7.setDate(today.getDate() + 7);
    const next7Str = next7.toISOString().slice(0, 10);

    const { data: records, error: recError } = await supabase
      .from('records')
      .select('id, vault_code, title, amount, due_or_expiry_date, status, category')
      .neq('status', 'paid')
      .neq('status', 'renewed')
      .neq('category', 'expenses')
      .gte('due_or_expiry_date', todayStr)
      .lte('due_or_expiry_date', next7Str);

    if (recError) {
      res.status(500).json({ error: recError.message });
      return;
    }

    if (!records || records.length === 0) {
      res.status(200).json({ ok: true, checked: 0, sent: 0, failed: 0 });
      return;
    }

    const vaultCodes = Array.from(new Set(records.map((r) => r.vault_code)));
    const { data: vaults, error: vaultError } = await supabase
      .from('vaults')
      .select('vault_code, family_name, recovery_whatsapp')
      .in('vault_code', vaultCodes)
      .not('recovery_whatsapp', 'is', null);

    if (vaultError) {
      res.status(500).json({ error: vaultError.message });
      return;
    }

    const vaultMap = new Map((vaults || []).map((v) => [v.vault_code, v]));

    let sent = 0;
    let failed = 0;

    for (const rec of records) {
      const vault = vaultMap.get(rec.vault_code);
      if (!vault?.recovery_whatsapp) continue;
      const toWhatsapp = normalizeToTwilioWhatsapp(vault.recovery_whatsapp);
      if (!toWhatsapp) continue;

      const msg = formatReminderMessage({
        familyName: vault.family_name || 'Family Vault',
        itemTitle: rec.title,
        expiryDate: rec.due_or_expiry_date,
        amount: Number(rec.amount) || 0,
      });

      const result = await sendTwilioWhatsappMessage({
        accountSid,
        authToken,
        from: whatsappFrom,
        to: toWhatsapp,
        body: msg,
      });
      if (result.ok) sent += 1;
      else failed += 1;
    }

    res.status(200).json({ ok: true, checked: records.length, sent, failed });
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
