// Seed script — Wunschbaum (Tool A)
// Reads docs/reference/copy-de-en.md (campaign texts, verbatim) and wishes.csv
// (41 wishes, verbatim) and prints idempotent SQL for the campaign row and the wishes.
// Usage: node scripts/seed.mjs > /tmp/seed.sql   then run it in the Supabase SQL editor
// (or via the Supabase MCP execute_sql). It never touches reservations or pledges.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const copy = readFileSync(path.join(root, 'docs/reference/copy-de-en.md'), 'utf8').replace(/\r\n/g, '\n');
const csv = readFileSync(path.join(root, 'docs/wishes.csv'), 'utf8').replace(/\r\n/g, '\n');

const q = (v) => (v === null || v === undefined || v === '' ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

// ---- campaign: settings table ----
const table = {};
for (const line of copy.split('\n')) {
  const m = line.match(/^\| ([a-z_ /]+) \| (.+) \|$/);
  if (m && m[1] !== 'Field') table[m[1].trim()] = m[2].trim();
}
const need = (k) => {
  if (!(k in table)) throw new Error(`copy-de-en.md: missing field ${k}`);
  return table[k];
};
const stripLink = (v) => v.replace(/\s*\((tel:|https?:)[^)]*\)\s*$/, '');
const lines = (v) => v.replace(/\s*\((?:two|three|four|five)\s+lines\)\s*$/, '').split(' / ').join('\n');
const [titleDe, titleEn] = need('title_de / title_en').split(' / ');

// ---- campaign: long texts ----
function section(name) {
  const start = copy.indexOf(`## ${name} `);
  if (start < 0) throw new Error(`copy-de-en.md: missing section ${name}`);
  const body = copy.slice(copy.indexOf('\n', start) + 1);
  const fence = body.match(/^\s*```\n([\s\S]*?)\n```/);
  if (fence) return fence[1];
  return body.split(/\n\n(?:Below the text:|## )/)[0].trim();
}

const campaign = {
  org_name: need('org_name'),
  org_url: need('org_url'),
  organiser_name: need('organiser_name'),
  organiser_email: need('organiser_email'),
  organiser_phone: stripLink(need('organiser_phone')),
  organiser_whatsapp: stripLink(need('organiser_whatsapp')),
  title_de: titleDe,
  title_en: titleEn,
  label_name_de: need('label_name_de'),
  label_name_en: need('label_name_en'),
  why_de: section('why_de'),
  why_en: section('why_en'),
  for_whom_de: section('for_whom_de'),
  for_whom_en: section('for_whom_en'),
  deadline: need('deadline'),
  release_until: need('release_until'),
  budget_label: need('budget_label'),
  address_organiser: need('address_organiser'),
  address_direct: lines(need('address_direct')),
  bank_details: lines(need('bank_details')),
  payment_reference_de: need('payment_reference_de'),
  payment_reference_en: need('payment_reference_en'),
};

// ---- wishes.csv ----
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQ = false;
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}
const [header, ...data] = parseCsv(csv);
const col = (n) => {
  const i = header.indexOf(n);
  if (i < 0) throw new Error(`wishes.csv: missing column ${n}`);
  return i;
};
const C = { nr: col('Nr'), gift: col('Wunsch'), en: col('Wish (EN)'), g: col('Geschlecht'), age: col('Alter'), hint: col('Hinweis'), link: col('Link (Inspiration)') };
const gender = (v) => {
  const s = v.trim().toLowerCase();
  if (['mädchen', 'w', 'girl'].includes(s)) return 'girl';
  if (['junge', 'm', 'boy'].includes(s)) return 'boy';
  if (s === '') return null;
  throw new Error(`wishes.csv: unknown Geschlecht "${v}"`);
};
const wishes = data.map((r) => {
  const code = r[C.nr].trim().padStart(3, '0');
  if (!/^\d{3}$/.test(code)) throw new Error(`wishes.csv: bad Nr "${r[C.nr]}"`);
  const age = r[C.age].trim();
  const link = r[C.link].trim();
  return { code, gift: r[C.gift], gift_en: r[C.en], gender: gender(r[C.g]), age: age === '' ? null : Number(age), hint: r[C.hint], link: link === '' ? null : link };
});

export const seedData = { campaign, wishes };

// ---- SQL ----
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
const keys = Object.keys(campaign);
let sql = 'begin;\n';
sql += `insert into public.campaign (${keys.join(', ')})\nvalues (${keys.map((k) => q(campaign[k])).join(',\n  ')})\n`;
sql += `on conflict (singleton) do update set ${keys.map((k) => `${k} = excluded.${k}`).join(', ')};\n`;
sql += 'insert into public.wishes (code, gift, gift_en, gender, age, hint, link) values\n';
sql += wishes.map((w) => `  (${q(w.code)}, ${q(w.gift)}, ${q(w.gift_en)}, ${q(w.gender)}, ${w.age ?? 'null'}, ${q(w.hint)}, ${q(w.link)})`).join(',\n');
sql += '\non conflict (code) do update set gift = excluded.gift, gift_en = excluded.gift_en, gender = excluded.gender, age = excluded.age, hint = excluded.hint, link = excluded.link;\n';
sql += 'commit;\n';
process.stdout.write(sql);
process.stderr.write(`campaign: ${keys.length} fields · wishes: ${wishes.length}\n`);
}
