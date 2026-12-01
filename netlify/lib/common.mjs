// Shared helpers for the four Netlify functions (tree, reserve, manage, pledge).
// The secret key lives only here, read from Netlify env. Nothing personal and no IP is ever logged.
import { createClient } from '@supabase/supabase-js';
import { createHash, randomBytes } from 'node:crypto';

export const MAX_BODY = 10 * 1024;
export const MIN_FILL_MS = 3000;

let client;
export function db() {
  if (!client) {
    const url = process.env.SUPABASE_DATABASE_URL || process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error('supabase_env_missing');
    client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}

export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

// Reads the body with the 10 KB limit and parses JSON. Returns { data } or { error: Response }.
export async function readJson(req) {
  if (req.method !== 'POST') return { error: json(405, { error: 'method_not_allowed' }) };
  const len = Number(req.headers.get('content-length') || 0);
  if (len > MAX_BODY) return { error: json(413, { error: 'too_large' }) };
  const text = await req.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_BODY) return { error: json(413, { error: 'too_large' }) };
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    return { data };
  } catch {
    return { error: json(400, { error: 'bad_request' }) };
  }
}

// Honeypot filled or form sent faster than 3 s → treat as a bot.
export function isBot(data) {
  const hp = data.website;
  const t = Number(data.t);
  return (typeof hp === 'string' && hp.trim() !== '') || !Number.isFinite(t) || t < MIN_FILL_MS;
}

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
export const clean = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
export const validName = (v) => v.length >= 2 && v.length <= 80;
export const validEmail = (v) => v.length <= 120 && EMAIL_RE.test(v);

export const newToken = () => randomBytes(32).toString('base64url'); // 256 bits
export const hashToken = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
export const validToken = (t) => typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t);

// Today's date in Europe/Berlin as YYYY-MM-DD (comparable with Postgres dates).
export const todayBerlin = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export function siteUrl() {
  return (process.env.PUBLIC_SITE_URL || process.env.URL || '').replace(/\/+$/, '');
}

// Send one email through Resend. Returns { status: 'sent'|'failed'|'skipped', error? }. No retries.
export async function sendEmail({ to, subject, html, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { status: 'skipped' };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'Anika Lerch · Wunschbaum <wunschbaum@greenfriend.org>',
        reply_to: process.env.EMAIL_REPLY_TO || 'anikalerch@greenfriend.org',
        to: [to],
        subject,
        html,
        text,
      }),
    });
    if (res.ok) return { status: 'sent' };
    const body = await res.text().catch(() => '');
    return { status: 'failed', error: `HTTP ${res.status} ${body}`.slice(0, 500) };
  } catch (e) {
    return { status: 'failed', error: String(e && e.message ? e.message : e).slice(0, 500) };
  }
}

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
