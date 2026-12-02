// Email content (spec Section 3, Email Arm). Text-first, warm, no logo, no company name.
// The gift is never part of the label line.
import { esc } from './common.mjs';

const MONTHS_DE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function fmtDate(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number);
  return lang === 'de' ? `${d}. ${MONTHS_DE[m - 1]} ${y}` : `${d} ${MONTHS_EN[m - 1]} ${y}`;
}

const digits = (s) => String(s || '').replace(/[^\d]/g, '');

const NOTICE = {
  de: 'Anika Lerch (anikalerch@greenfriend.org) speichert deinen Namen und deine E-Mail-Adresse, um dein Geschenk dem richtigen Kind zuzuordnen, dir die Infos zu deinem Wunsch zu schicken und dich etwa eine Woche vor der Frist zu erinnern – auf Grundlage deiner Einwilligung. Die Daten werden bis spätestens 31. Januar 2027 gelöscht. Gespeichert werden sie bei Supabase (EU, Frankfurt); die Seite läuft über Netlify und E-Mails werden über Resend verschickt. Nur Anika sieht deine Angaben; andere Teilnehmende sehen nur, dass ein Wunsch vergeben ist. Du kannst deine Daten jederzeit einsehen, korrigieren oder löschen lassen – schreib an anikalerch@greenfriend.org. Du kannst dich außerdem bei einer Datenschutzbehörde beschweren.',
  en: 'Anika Lerch (anikalerch@greenfriend.org) stores your name and email to match your gift to the right child, send you the details of your wish and remind you about a week before the deadline – on the basis of your consent. The data is deleted by 31 January 2027 at the latest. It is held on Supabase (EU, Frankfurt); the page runs on Netlify, and emails are sent through Resend. Only Anika sees your details; other participants only see that a wish is taken. You can ask to see, correct or delete your data at any time by writing to anikalerch@greenfriend.org, and you can complain to a data protection authority.',
};

// Confirmation email to the donor after a reservation.
export function confirmationEmail({ lang, name, wish, delivery, campaign, link }) {
  const de = lang === 'de';
  const gift = de ? wish.gift : wish.gift_en || wish.gift;
  const no = de ? `Nr. ${wish.code}` : `No. ${wish.code}`;
  const labelName = de ? campaign.label_name_de : campaign.label_name_en;
  const deadline = fmtDate(campaign.deadline, lang);
  const until = fmtDate(campaign.release_until, lang);
  const who = wish.gender === 'girl' ? (de ? 'Mädchen' : 'Girl') : wish.gender === 'boy' ? (de ? 'Junge' : 'Boy') : de ? 'Kind' : 'Child';
  const age = wish.age != null ? (de ? `, ${wish.age} Jahre` : `, ${wish.age} years`) : '';
  const addrLines = (delivery === 'direct' ? campaign.address_direct : campaign.address_organiser).split('\n');

  const subject = de ? `Dein Wunsch ${no} – ${gift} 🎄` : `Your wish ${no} – ${gift} 🎄`;

  const step3 =
    delivery === 'direct'
      ? de
        ? `Leg das eingepackte Geschenk in einen Versandkarton und schreib ${no} auch auf den Karton. Schick ihn so an Friedensdorf International, dass er bis ${deadline} ankommt:`
        : `Put the wrapped gift in a shipping box and write ${no} on the box as well. Post it to Friedensdorf International so it arrives by ${deadline}:`
      : de
        ? `Bring das eingepackte Geschenk bis ${deadline} zu ${campaign.organiser_name}:`
        : `Bring the wrapped gift to ${campaign.organiser_name} by ${deadline}:`;

  const t = de
    ? {
        hello: `Hallo ${name},`,
        thanks: 'danke, dass du einen Wunsch vom Wunschbaum erfüllst – du zauberst einem Kind ein Lächeln ins Gesicht!',
        yourWish: 'Dein Wunsch',
        steps: 'So geht es weiter',
        s1t: 'Geschenk kaufen',
        s1: `Für max. ${campaign.budget_label}.`,
        s2t: 'Als Geschenk einpacken & beschriften mit:',
        s2n: 'Schreib das gut sichtbar außen auf das Geschenkpapier – aber nicht, was drin ist.',
        s3t: delivery === 'direct' ? 'Verschicken' : 'Vorbeibringen',
        linkT: 'Dein persönlicher Link',
        linkS: `Mit diesem Link siehst du deinen Wunsch jederzeit wieder, kannst den Weg ändern oder ihn aufheben (bis ${until}).`,
        reminder: 'Etwa eine Woche vor der Frist schickt dir Anika eine kurze Erinnerung per E-Mail.',
        questions: 'Fragen? Melde dich gern:',
        whatsapp: 'WhatsApp',
        phone: 'Telefon',
        notice: 'Datenschutz',
        bye: 'Herzliche Grüße\nAnika',
      }
    : {
        hello: `Hi ${name},`,
        thanks: "thank you for granting a wish from the Wishing Tree – you're putting a smile on a child's face!",
        yourWish: 'Your wish',
        steps: 'What happens next',
        s1t: 'Buy the gift',
        s1: `For max. ${campaign.budget_label}.`,
        s2t: 'Gift-wrap it & label it with:',
        s2n: "Write this clearly on the outside of the wrapping – but not what's inside.",
        s3t: delivery === 'direct' ? 'Send it' : 'Bring it',
        linkT: 'Your personal link',
        linkS: `With this link you can see your wish again, change how it gets there or release it (until ${until}).`,
        reminder: 'About a week before the deadline, Anika will send you a short reminder by email.',
        questions: 'Questions? Feel free to get in touch:',
        whatsapp: 'WhatsApp',
        phone: 'Phone',
        notice: 'Privacy',
        bye: 'Warm wishes\nAnika',
      };

  const label = `${no} · ${labelName}`;
  const contact = `${campaign.organiser_name} · ${campaign.organiser_email} · ${t.phone} ${campaign.organiser_phone} · ${t.whatsapp} ${campaign.organiser_whatsapp}`;

  const text = [
    t.hello, '', t.thanks, '',
    `${t.yourWish}: ${no} – ${gift} (${who}${age})`, '',
    `${t.steps}:`,
    `1. ${t.s1t} – ${t.s1}`,
    `2. ${t.s2t} ${label}`,
    `   ${t.s2n}`,
    `3. ${t.s3t} – ${step3}`,
    ...addrLines.map((l) => `   ${l}`), '',
    `${t.linkT}: ${link}`,
    t.linkS, '',
    t.reminder, '',
    `${t.questions} ${contact}`, '',
    t.bye, '', '—', `${t.notice}: ${NOTICE[lang]}`,
  ].join('\n');

  const p = 'margin:0 0 14px;';
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#fbf6ec;">
<div style="max-width:560px;margin:0 auto;padding:28px 22px;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#1d1a16;">
<p style="${p}">${esc(t.hello)}</p>
<p style="${p}">${esc(t.thanks)}</p>
<div style="border:1px solid #e6d9bf;border-radius:10px;background:#fff;padding:14px 16px;margin:0 0 18px;">
<div style="color:#c63d3a;font-weight:bold;font-size:13px;letter-spacing:.06em;text-transform:uppercase;">${esc(t.yourWish)} ${esc(no)}</div>
<div style="font-family:Georgia,serif;font-size:21px;margin:4px 0 2px;">${esc(gift)}</div>
<div style="color:#6b6257;font-size:14px;">${esc(who + age)} · max. ${esc(campaign.budget_label)}</div>
</div>
<p style="margin:0 0 8px;font-weight:bold;">${esc(t.steps)}</p>
<p style="${p}"><b>1. ${esc(t.s1t)}</b><br>${esc(t.s1)}</p>
<p style="margin:0 0 6px;"><b>2. ${esc(t.s2t)}</b></p>
<div style="display:inline-block;border:2px solid #c63d3a;border-radius:6px;padding:8px 16px;margin:0 0 6px;text-align:center;background:#fff;">
<div style="font-family:Georgia,serif;color:#c63d3a;font-size:22px;font-weight:bold;">${esc(no)}</div><div>${esc(labelName)}</div></div>
<p style="${p}color:#6b6257;font-size:14px;">${esc(t.s2n)}</p>
<p style="margin:0 0 4px;"><b>3. ${esc(t.s3t)}</b><br>${esc(step3)}</p>
<p style="${p}font-weight:bold;">${addrLines.map(esc).join('<br>')}</p>
<p style="margin:18px 0 6px;font-weight:bold;">${esc(t.linkT)}</p>
<p style="margin:0 0 6px;"><a href="${esc(link)}" style="color:#1b4a37;">${esc(link)}</a></p>
<p style="${p}">${esc(t.linkS)}</p>
<p style="${p}">${esc(t.reminder)}</p>
<p style="${p}">${esc(t.questions)}<br>${esc(campaign.organiser_name)} · <a href="mailto:${esc(campaign.organiser_email)}" style="color:#1b4a37;">${esc(campaign.organiser_email)}</a><br>
${esc(t.phone)} <a href="tel:+${digits(campaign.organiser_phone)}" style="color:#1b4a37;">${esc(campaign.organiser_phone)}</a> · ${esc(t.whatsapp)} <a href="https://wa.me/${digits(campaign.organiser_whatsapp)}" style="color:#1b4a37;">${esc(campaign.organiser_whatsapp)}</a></p>
<p style="${p}white-space:pre-line;">${esc(t.bye)}</p>
<p style="margin:24px 0 0;padding-top:12px;border-top:1px solid #e6d9bf;color:#8a8175;font-size:12px;"><b>${esc(t.notice)}:</b> ${esc(NOTICE[lang])}</p>
</div></body></html>`;

  return { subject, html, text };
}

// Short notice to the organiser when a donor releases a wish.
export function releaseEmail({ code, gift, donor_name, donor_email }) {
  const line = `Wunsch Nr. ${code} wurde wieder freigegeben`;
  const detail = `${gift} – ${donor_name || ''} <${donor_email || ''}>`;
  return {
    subject: line,
    text: `${line}\n${detail}`,
    html: `<p style="font-family:Helvetica,Arial,sans-serif;font-size:15px;">${esc(line)}<br>${esc(detail)}</p>`,
  };
}
