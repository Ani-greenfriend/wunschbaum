// reserve — create one reservation (access-matrix §6 #3).
// Bot check (honeypot / < 3 s) → silent fake success, nothing written. Body ≤ 10 KB. Every field validated.
// Atomic: the partial unique index decides; the loser gets `taken`. Token ≥128 bit, only its SHA-256 stored.
import { db, json, readJson, isBot, clean, validName, validEmail, newToken, hashToken, todayBerlin, siteUrl, sendEmail } from '../lib/common.mjs';
import { confirmationEmail } from '../lib/emails.mjs';

export default async (req) => {
  const { data, error } = await readJson(req);
  if (error) return error;

  const code = clean(data.code);
  const name = clean(data.name);
  const email = clean(data.email).toLowerCase();
  const delivery = data.delivery;
  const lang = data.lang;

  // Bots get an answer that looks like success; nothing is written.
  if (isBot(data)) return json(200, { ok: true, token: newToken(), code });

  const fields = {};
  if (!/^\d{3}$/.test(code)) fields.code = 'invalid';
  if (!validName(name)) fields.name = 'invalid';
  if (!validEmail(email)) fields.email = 'invalid';
  if (data.consent !== true) fields.consent = 'required';
  if (delivery !== 'organiser' && delivery !== 'direct') fields.delivery = 'invalid';
  if (lang !== 'de' && lang !== 'en') fields.lang = 'invalid';
  if (Object.keys(fields).length) return json(422, { error: 'invalid', fields });

  try {
    const s = db();
    const [c, w] = await Promise.all([
      s.from('campaign')
        .select('deadline,release_until,budget_label,label_name_de,label_name_en,address_organiser,address_direct,organiser_name,organiser_email,organiser_phone,organiser_whatsapp')
        .limit(1).maybeSingle(),
      s.from('wishes').select('id,code,gift,gift_en,gender,age').eq('code', code).maybeSingle(),
    ]);
    if (c.error || w.error || !c.data) throw new Error('query_failed');
    if (!w.data) return json(404, { error: 'wish_not_found' });
    if (todayBerlin() > c.data.deadline) return json(409, { error: 'closed' });

    const token = newToken();
    const ins = await s
      .from('reservations')
      .insert({
        wish_id: w.data.id,
        donor_name: name,
        donor_email: email,
        consent_at: new Date().toISOString(),
        delivery,
        lang,
        manage_token_hash: hashToken(token),
      })
      .select('id')
      .single();
    if (ins.error) {
      if (ins.error.code === '23505') return json(409, { error: 'taken' });
      throw new Error('insert_failed');
    }

    // Email arm: skipped without RESEND_API_KEY; a failure is written on the row; no retries.
    const link = `${siteUrl()}/r/${token}`;
    const mail = confirmationEmail({ lang, name, wish: w.data, delivery, campaign: c.data, link });
    const sent = process.env.RESEND_API_KEY ? await sendEmail({ to: email, ...mail }) : { status: 'skipped' };
    await s
      .from('reservations')
      .update({ email_status: sent.status, email_error: sent.error || null })
      .eq('id', ins.data.id);

    return json(200, { ok: true, token, code, email: sent.status });
  } catch {
    console.error('reserve: failed');
    return json(503, { error: 'unavailable' });
  }
};

export const config = { path: '/api/reserve' };
