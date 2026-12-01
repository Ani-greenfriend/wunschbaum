// pledge — report a money donation (access-matrix §6 #5). No amount. Repeats count.
// Bot check → silent success. Body ≤ 10 KB. Name/email optional; consent required if either is given.
import { db, json, readJson, isBot, clean, validName, validEmail } from '../lib/common.mjs';

export default async (req) => {
  const { data, error } = await readJson(req);
  if (error) return error;
  if (isBot(data)) return json(200, { ok: true });

  const name = clean(data.name);
  const email = clean(data.email).toLowerCase();
  const fields = {};
  if (name && !validName(name)) fields.name = 'invalid';
  if (email && !validEmail(email)) fields.email = 'invalid';
  if ((name || email) && data.consent !== true) fields.consent = 'required';
  if (Object.keys(fields).length) return json(422, { error: 'invalid', fields });

  try {
    const ins = await db()
      .from('pledges')
      .insert({
        donor_name: name || null,
        donor_email: email || null,
        consent_at: name || email ? new Date().toISOString() : null,
      });
    if (ins.error) throw new Error('insert_failed');
    return json(200, { ok: true });
  } catch {
    console.error('pledge: failed');
    return json(503, { error: 'unavailable' });
  }
};

export const config = { path: '/api/pledge' };
