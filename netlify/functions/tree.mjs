// tree — read-only public projection (access-matrix §6 #2).
// Returns campaign public fields, each wish's code/gift/gift_en/gender/age/link + computed `taken`,
// and the counts. Never donor fields, token hashes or `hint`.
import { db, json } from '../lib/common.mjs';

const CAMPAIGN_FIELDS = [
  'org_name', 'org_url', 'organiser_name', 'organiser_email', 'organiser_phone', 'organiser_whatsapp',
  'title_en', 'title_de', 'label_name_de', 'label_name_en', 'why_en', 'why_de', 'for_whom_en', 'for_whom_de',
  'deadline', 'release_until', 'budget_label', 'address_organiser', 'address_direct', 'bank_details',
  'payment_reference_en', 'payment_reference_de', 'status',
].join(',');

export default async (req) => {
  if (req.method !== 'GET') return json(405, { error: 'method_not_allowed' });
  try {
    const s = db();
    const [c, w, r, p] = await Promise.all([
      s.from('campaign').select(CAMPAIGN_FIELDS).limit(1).maybeSingle(),
      s.from('wishes').select('id,code,gift,gift_en,gender,age,link').order('code'),
      s.from('reservations').select('wish_id').in('status', ['reserved', 'received']),
      s.from('pledges').select('id', { count: 'exact', head: true }),
    ]);
    if (c.error || w.error || r.error || p.error) throw new Error('query_failed');

    const takenIds = new Set((r.data || []).map((x) => x.wish_id));
    const wishes = (w.data || []).map((x) => ({
      code: x.code,
      gift: x.gift,
      gift_en: x.gift_en,
      gender: x.gender,
      age: x.age,
      link: x.link || null,
      taken: takenIds.has(x.id),
    }));
    return json(200, {
      campaign: c.data,
      wishes,
      total: wishes.length,
      granted: wishes.filter((x) => x.taken).length,
      pledges: p.count || 0,
    });
  } catch {
    console.error('tree: failed');
    return json(503, { error: 'unavailable' });
  }
};

export const config = { path: '/api/tree' };
