// manage — the token holder's narrow actions on their one reservation (access-matrix §6 #4, #5b).
// actions: get | delivery (until the deadline) | release (until release_until, Europe/Berlin) |
// claim (spec "Open your reservation with your email": wish code + email, no token needed yet —
// a match returns a fresh token, same shape as a personal link; the check and its 5-attempt/hour
// limit run only in claim_reservation(), never by comparing a hash in the browser).
import { db, json, readJson, validToken, validEmail, clean, newToken, hashToken, todayBerlin, sendEmail } from '../lib/common.mjs';
import { releaseEmail } from '../lib/emails.mjs';

export default async (req) => {
  const { data, error } = await readJson(req);
  if (error) return error;

  const { token, action } = data;
  if (!['get', 'delivery', 'release', 'claim'].includes(action)) return json(400, { error: 'bad_request' });

  if (action === 'claim') {
    const code = clean(data.code);
    const email = clean(data.email).toLowerCase();
    if (!/^\d{3}$/.test(code) || !validEmail(email)) return json(422, { error: 'invalid' });
    try {
      const s = db();
      const newTok = newToken();
      const { data: rel, error: e } = await s.rpc('claim_reservation', { p_code: code, p_email: email, p_new_token_hash: hashToken(newTok) });
      if (e) throw new Error('claim_failed');
      if (!rel.ok) return json(rel.error === 'too_many_attempts' ? 429 : 404, { error: rel.error });
      return json(200, { ok: true, token: newTok, reservation: rel.reservation });
    } catch {
      console.error('manage: claim failed');
      return json(503, { error: 'unavailable' });
    }
  }

  if (!validToken(token)) return json(404, { error: 'invalid_link' });
  if (action === 'delivery' && data.delivery !== 'organiser' && data.delivery !== 'direct') {
    return json(422, { error: 'invalid', fields: { delivery: 'invalid' } });
  }
  const hash = hashToken(token);

  try {
    const s = db();

    if (action === 'release') {
      const { data: rel, error: e } = await s.rpc('release_reservation', { p_token_hash: hash });
      if (e) {
        if (/release_closed/.test(e.message)) return json(409, { error: 'release_closed' });
        if (/not_found/.test(e.message)) return json(404, { error: 'invalid_link' });
        throw new Error('release_failed');
      }
      // Short notice to the organiser; failure is not retried.
      const c = await s.from('campaign').select('organiser_email').limit(1).maybeSingle();
      if (c.data?.organiser_email) await sendEmail({ to: c.data.organiser_email, ...releaseEmail(rel) });
      return json(200, { ok: true, released: rel.code });
    }

    const [r, c] = await Promise.all([
      s.from('reservations')
        .select('id,delivery,lang,status,wishes(code,gift,gift_en,gender,age)')
        .eq('manage_token_hash', hash)
        .eq('status', 'reserved')
        .maybeSingle(),
      s.from('campaign').select('deadline,release_until').limit(1).maybeSingle(),
    ]);
    if (r.error || c.error || !c.data) throw new Error('query_failed');
    if (!r.data) return json(404, { error: 'invalid_link' });

    let delivery = r.data.delivery;
    if (action === 'delivery') {
      if (todayBerlin() > c.data.deadline) return json(409, { error: 'closed' });
      const u = await s
        .from('reservations')
        .update({ delivery: data.delivery })
        .eq('id', r.data.id)
        .eq('status', 'reserved')
        .select('delivery')
        .maybeSingle();
      if (u.error) throw new Error('update_failed');
      if (!u.data) return json(404, { error: 'invalid_link' });
      delivery = u.data.delivery;
    }

    const w = r.data.wishes;
    return json(200, {
      ok: true,
      reservation: {
        code: w.code,
        gift: w.gift,
        gift_en: w.gift_en,
        gender: w.gender,
        age: w.age,
        delivery,
        lang: r.data.lang,
        status: r.data.status,
        can_release: todayBerlin() <= c.data.release_until,
      },
    });
  } catch {
    console.error('manage: failed');
    return json(503, { error: 'unavailable' });
  }
};

export const config = { path: '/api/manage' };
