#!/usr/bin/env python3
"""Port docs/reference/prototype.html into the Vite app.
Keeps CSS, markup, SVG, layout, strings and music verbatim; swaps the data layer
(window.claude storage, demo data, organiser UI, wizard) for the Netlify functions."""
import re, sys, pathlib

root = pathlib.Path(sys.argv[1])
proto = (root / 'docs/reference/prototype.html').read_text(encoding='utf-8')
lines = proto.split('\n')

def block(a, b):  # 1-based inclusive line numbers of prototype.html
    return '\n'.join(lines[a - 1:b])

css = block(11, 504)  # inside <style> … </style>
body = block(508, 683)  # inside <body> … before <script>
js = block(686, 2058)  # inside <script> … </script>

def sub(text, old, new, count=1):
    n = text.count(old)
    if n != count:
        raise SystemExit(f'expected {count}× but found {n}×: {old[:90]!r}')
    return text.replace(old, new)

def cut(text, start, end):
    i = text.index(start); j = text.index(end, i)
    return text[:i] + text[j:]

def replace_between(text, start, end, new):
    i = text.index(start); j = text.index(end, i)
    return text[:i] + new + text[j:]

# ---------------- markup ----------------
# Allowed difference 1: no organiser gear/menu, no wizard, no manage view.
body = cut(body, '      <div class="adminwrap" id="adminWrap" hidden>', '    </div>\n    <div class="topright">')
body = sub(body, '    </div>\n    <div class="topright">', '    </div>\n    <div class="topright">')
body = cut(body, '  <!-- WIZARD -->', '</div>\n\n<button class="musicbtn"')
body = sub(body, '      <div class="campsel" id="campsel" hidden><span>Tree:</span><select id="campselect"></select></div>\n', '')

# ---------------- script ----------------
# Organiser UI (symbolic editor, wizard, admin) is not built.
js = cut(js, '/* ---------- symbolic gift editor (wizard + admin) ---------- */', '/* ---------- snow ---------- */')

js = sub(js, 'const ART_URL = "https://claude.ai/artifact/LhX3WcdN5NRZQLzwCAG8Bx";\n', '')
js = sub(js, '''  db:null, user:null, me:null, isAdmin:false, canWrite:null, demo:false,''',
             '''  db:null, user:null, me:"me", isAdmin:false, canWrite:null, demo:false, dl:false, tokens:{}, pledged:false,''')

# Data layer: demo data + window.claude boot → Netlify functions.
DATA = r'''/* ---------- data layer: Netlify functions (/api/tree, /api/reserve, /api/manage, /api/pledge) ---------- */
const TOKEN_KEY = "wb-tokens";
function loadTokens(){ try{ const t=JSON.parse(store.get(TOKEN_KEY)||"{}"); return t&&typeof t==="object"?t:{}; }catch(e){ return {}; } }
function saveTokens(){ store.set(TOKEN_KEY, JSON.stringify(S.tokens)); }
async function api(path, body){
  const r = await fetch("/api/"+path, body ? {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(body)} : {cache:"no-store"});
  let data=null; try{ data=await r.json(); }catch(e){}
  if(!r.ok){ const err=new Error((data&&data.error)||"http_"+r.status); err.code=(data&&data.error)||"http_"+r.status; err.status=r.status; throw err; }
  return data;
}
function berlinToday(){ return new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()); }
function isClosed(c){ return !!(c && c.deadline && berlinToday() > c.deadline); }
function mapCampaign(x){
  return {id:"c", org:x.org_name, orgWeb:x.org_url||"", company:x.organiser_name, organiserEmail:x.organiser_email,
    title:x.title_en, title_de:x.title_de, forWhom:x.for_whom_en, forWhom_de:x.for_whom_de,
    purposeText:x.why_en, purposeText_de:x.why_de, deadline:x.deadline, releaseUntil:x.release_until,
    budget:x.budget_label, dropoff:x.address_organiser, shipTo:x.address_direct, bank:x.bank_details,
    donateRef:x.payment_reference_en, donateRef_de:x.payment_reference_de,
    labelName_en:x.label_name_en, labelName_de:x.label_name_de, secondHand:"", donateUrl:"", symbolic:[], createdAt:1};
}
let pendingOpen = null;
function applyTree(d){
  const prev = S.reservations;
  S.campaigns = d.campaign ? [mapCampaign(d.campaign)] : [];
  S.wishes = (d.wishes||[]).map(w=>({id:w.code, campaignId:"c", code:w.code, gift:w.gift, gift_en:w.gift_en, gender:w.gender||"", age:w.age, link:w.link||""}));
  const next = {};
  (d.wishes||[]).forEach(w=>{ if(w.taken){ const own=!!S.tokens[w.code]; next[w.code] = {wishId:w.code, by:own?S.me:"x", delivery:(prev[w.code]&&prev[w.code].delivery)||(own?S.tokens[w.code].delivery:null)}; } });
  // a token for a wish that is no longer taken was released elsewhere: forget it
  Object.keys(S.tokens).forEach(code=>{ if(!next[code] && S.loaded) { delete S.tokens[code]; saveTokens(); } });
  S._popped = S.loaded ? Object.keys(next).filter(k=>!prev[k]) : null;
  S.reservations = next;
  S.pledges = Array.from({length:d.pledges||0}, (_,i)=>({id:"p"+i, campaignId:"c"}));
  const c = S.campaigns[0];
  if(c) document.title = txt(c,"title") || document.title;
}
async function refresh(){
  try{ const d = await api("tree"); applyTree(d); S.loaded=true; hideBanner(); render(); }
  catch(e){ S.loaded=true; showBanner(S.campaigns.length ? "Connection interrupted – the view may be out of date." : "The data can't be loaded right now. Please try again later."); render(); }
}
async function loadOwn(code){
  const t = S.tokens[code]; if(!t) return null;
  try{ const d = await api("manage", {token:t.token, action:"get"}); const r=d.reservation; S.tokens[code]={...t, delivery:r.delivery, canRelease:r.can_release}; saveTokens(); return r; }
  catch(e){ if(e.status===404){ delete S.tokens[code]; saveTokens(); } return null; }
}
function invalidLink(){
  openModal(`<div class="bigtag"><div class="w" style="font-size:24px">${L("This link is not (or no longer) valid.","Dieser Link ist nicht (mehr) gültig.")}</div><button class="btn dark full" id="toTree">${L("To the tree","Zum Baum")}</button></div>`);
  $("#toTree").onclick=closeModal;
}
/* ---------- boot ---------- */
async function boot(){
  S.tokens = loadTokens();
  // personal link /r/<token>: keep the token in this browser, then show the tree with the confirmation open
  const m = location.pathname.match(/^\/r\/([A-Za-z0-9_-]{43})\/?$/);
  if(m){ pendingOpen = m[1]; try{ history.replaceState(null,"","/"); }catch(e){} }
  bindUI();
  render();
  const timer = setTimeout(()=>{ if(!S.loaded){ showBanner("The data can't be loaded right now. Please try again later."); } }, 10000);
  await refresh(); clearTimeout(timer);
  await Promise.all(Object.keys(S.tokens).map(code=>loadOwn(code)));
  if(pendingOpen){
    const tok = pendingOpen; pendingOpen = null;
    try{
      const d = await api("manage", {token:tok, action:"get"}); const r = d.reservation;
      S.tokens[r.code] = {token:tok, delivery:r.delivery, canRelease:r.can_release}; saveTokens();
      await refresh();
      openWish(r.code);
    }catch(e){ invalidLink(); }
  }
  render();
  setInterval(()=>{ if(!document.hidden) refresh(); }, 20000);
}
'''
js = replace_between(js, '/* ---------- demo data (preview only) ---------- */', 'function showBanner(', DATA)
js = sub(js, 'function hideBanner(){ if(!S.demo) $("#banner").hidden=true; }', 'function hideBanner(){ $("#banner").hidden=true; }')

# Label name and payment reference per language (spec Section 9).
js = sub(js, 'function pkgName(c){ const y=((c&&c.deadline)||"").slice(0,4) || YEAR; return (c&&c.labelName_en) || ("Wishing Tree " + y); } // one label for both languages',
             'function pkgName(c){ const y=((c&&c.deadline)||"").slice(0,4) || YEAR; return (c&&L(c.labelName_en,c.labelName_de||c.labelName_en)) || ("Wishing Tree " + y); }')
js = sub(js, 'function refOf(c){ return c.donateRef || ("Wishing Tree " + ((c.deadline||"").slice(0,4) || YEAR)); } // one payment reference for both languages',
             'function refOf(c){ return L(c.donateRef, c.donateRef_de||c.donateRef) || ("Wishing Tree " + ((c.deadline||"").slice(0,4) || YEAR)); }')
# Release cut-off from campaign.release_until, Europe/Berlin.
js = sub(js, 'function relUntil(c){ if(!c||!c.deadline) return null; const d=new Date(c.deadline+"T12:00:00"); d.setDate(d.getDate()-2); return d.toISOString().slice(0,10); }',
             'function relUntil(c){ return (c && c.releaseUntil) || null; }')
js = sub(js, 'function canRelease(c){ const r=relUntil(c); return !r || new Date().toISOString().slice(0,10)<=r; }',
             'function canRelease(c){ const r=relUntil(c); return !r || berlinToday()<=r; }')

# Routing: one page, no organiser views.
ROUTING = r'''/* ---------- UI binding ---------- */
function bindUI(){
  document.addEventListener("click",e=>{ const a=e.target.closest("[data-totree]"); if(!a) return; e.preventDefault(); const t=$("#wishtree"); if(t) t.scrollIntoView({behavior:"smooth",block:"start"}); });
  document.querySelectorAll("#langSw button").forEach(b=>b.onclick=()=>{ S.lang=b.dataset.l; store.set("wb-lang",S.lang); const c=curCampaign(); if(c) document.title=txt(c,"title")||document.title; render(); applyStatic(); });
  document.querySelectorAll("#viewtoggle button").forEach(b=>b.onclick=()=>{ S.mode=b.dataset.m; document.querySelectorAll("#viewtoggle button").forEach(x=>x.classList.toggle("on",x===b)); render(); });
  $("#scrim").onclick = e => { if(e.target.id==="scrim") closeModal(); };
  document.addEventListener("keydown", e=>{ if(e.key==="Escape") closeModal(); });
  window.addEventListener("resize", ()=>{ clearTimeout(S._rz); S._rz=setTimeout(renderTree,150); });
}

/* ---------- render ---------- */
function render(){ renderDonor(); }
'''
js = replace_between(js, '/* ---------- UI binding & routing ---------- */', 'function renderDonor(){', ROUTING)
js = sub(js, '      S.isAdmin ? `<h2>No Wishing Tree yet</h2><p>Set up your first Wishing Tree – choose an organisation, write your background, upload the wish list.</p><p><button class="btn gold" id="startBtn">Create a tree</button></p>`\n                : ', '      ')
js = sub(js, '    const sb=$("#startBtn"); if(sb) sb.onclick=()=>go("create");\n', '')
js = sub(js, '  const sel = $("#campsel"); sel.hidden=true;\n', '')
js = sub(js, '  renderDonate(c); renderFaq(c); renderOnline(c);', '  renderDonate(c); renderFaq(c); renderOnline(c);')

# Money donations: reports cannot be deleted (no delete anywhere); repeats count.
js = sub(js, '  const mine = S.pledges.find(p=>p.campaignId===c.id && !p.giftId && S.me && p.by===S.me);',
             '  const mine = S.pledged;')
js = sub(js, '${mine ? `<div class="pledged">✓ ${L("Thank you for your donation!","Danke für deine Spende!")} <button class="linkbtn" id="unpledge">${L("undo","rückgängig")}</button></div>`:""}',
             '${mine ? `<div class="pledged">✓ ${L("Thank you for your donation!","Danke für deine Spende!")}</div>`:""}')
js = cut(js, '  const up=$("#unpledge"); if(up) up.onclick=async()=>{', '}\nfunction renderOnline(c){')
PLEDGE = r'''  S.formOpenedAt = Date.now();
  $("#plOk").onclick=async()=>{
    const ct=readContact(false); if(ct.error){ $("#plErr").textContent=ct.error; return; }
    const b=$("#plOk"); b.disabled=true;
    try{
      await api("pledge", {name:ct.name, email:ct.email, consent:ct.ok, website:($("#cWeb")?.value||""), t:Date.now()-(S.formOpenedAt||Date.now())});
      S.pledged=true; closeModal(); confetti(); toast(L("Thank you! 💛","Danke! 💛")); refresh();
    }catch(e){ b.disabled=false; $("#plErr").textContent = L("That didn't work – please try again.","Das hat nicht geklappt – bitte versuch es noch einmal."); }
  };
}
'''
js = replace_between(js, '  $("#plOk").onclick=async()=>{', '\n/* ---------- FAQ ---------- */', PLEDGE)

# Contact fields: never pre-filled, autofill off, invisible honeypot (allowed difference 3).
js = sub(js, '''    <label class="consent"><input type="checkbox" id="cOk" ${mc.consent?"checked":""}>''',
             '''    <input id="cWeb" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0" value="">
    <label class="consent"><input type="checkbox" id="cOk">''')
js = replace_between(js, 'async function saveContact(ct){', 'function personName(by){', 'async function saveContact(ct){ /* nothing is kept in the browser except the personal link */ }\n')
js = sub(js, 'function personName(by){ const ct=S.contacts[by]; return ct && ct.name ? ct.name : ""; }\n', '')

# Wish modal: reserving closed after the deadline; fill-time start.
js = sub(js, '''  const readOnly = !S.demo && (S.canWrite===false);''',
             '''  if(isClosed(c)){
    openModal(`<div class="bigtag"><div class="no">${L("WISH NO.","WUNSCH NR.")} ${esc(w.code)}</div><div class="w">${esc(giftOf(w))}</div>${meta}<p class="note" style="font-size:15px">${L("The initiative has ended – thank you!","Die Aktion ist abgeschlossen – danke!")}</p><button class="btn dark full" id="other">${L("Back to the tree","Zurück zum Baum")}</button></div>`);
    $("#other").onclick=closeModal; return;
  }
  S.formOpenedAt = Date.now();
  const readOnly = false;''')
js = sub(js, '''  if(mine){ openModal(successHTML(w,c,true,r.delivery)); bindSuccess(w,c); return; }''',
             '''  if(mine){ const t=S.tokens[w.code]||{}; openModal(successHTML(w,c,true,t.delivery||r.delivery)); bindSuccess(w,c); return; }''')

# Claim-by-email (spec "Open your reservation with your email"): the check runs
# server-side in `manage` (action "claim"), never a client-side hash compare;
# a match returns a fresh token, same as a personal link.
CLAIM = r'''    const go=async()=>{ const e=($("#clMail").value||"").trim(); if(!e){ $("#clErr").textContent=L("Please enter your email address.","Bitte gib deine E-Mail-Adresse ein."); return; }
      const btn=$("#clBtn"); btn.disabled=true;
      try{
        const d=await api("manage",{action:"claim", code:w.code, email:e});
        S.tokens[w.code]={token:d.token, delivery:d.reservation.delivery, canRelease:d.reservation.can_release}; saveTokens();
        S.reservations[w.id]={wishId:w.id, by:S.me, delivery:d.reservation.delivery};
        openModal(successHTML(w,c,true,d.reservation.delivery)); bindSuccess(w,c); refresh();
      }catch(err){
        btn.disabled=false;
        $("#clErr").textContent = err.code==="too_many_attempts" ? L("Too many attempts – please write to anikalerch@greenfriend.org.","Zu viele Versuche – bitte schreib an anikalerch@greenfriend.org.") : L("This email doesn't match the reservation.","Diese E-Mail-Adresse passt nicht zu der Reservierung.");
      } };'''
js = replace_between(js, '    let tries=0;', '    $("#clBtn").onclick=go;', CLAIM + '\n')

RESERVE = r'''async function reserve(w){
  const btn=$("#resBtn"), err=$("#resErr");
  const ct = readContact(true); if(ct.error){ err.textContent=ct.error; return; }
  const c=curCampaign();
  const deliv = readDelivery(c); if(!deliv){ err.textContent=L("Please choose how your gift will get there.","Bitte wähle, wie dein Geschenk ankommt."); return; }
  btn.disabled=true; btn.textContent=L("Reserving …","Wird reserviert …");
  try{
    const d = await api("reserve", {code:w.code, name:ct.name, email:ct.email, consent:ct.ok, delivery:deliv, lang:S.lang, website:($("#cWeb")?.value||""), t:Date.now()-(S.formOpenedAt||Date.now())});
    S.tokens[w.code] = {token:d.token, delivery:deliv, canRelease:canRelease(c)}; saveTokens();
    S.reservations[w.id]={wishId:w.id,by:S.me,delivery:deliv}; S._popped=[w.id];
    openModal(successHTML(w,c,false,deliv)); bindSuccess(w,c); confetti(); render(); refresh();
  }catch(e){
    btn.disabled=false; btn.textContent="🎁 "+L("Grant this wish","Diesen Wunsch erfüllen");
    err.textContent = e.code==="taken" ? L("Someone was faster – this wish has just been taken. Feel free to pick another one!","Da war jemand schneller – dieser Wunsch ist gerade vergeben worden. Suche dir gern einen anderen aus!")
      : e.code==="closed" ? L("The initiative has ended – thank you!","Die Aktion ist abgeschlossen – danke!")
      : e.code==="invalid" ? (e.status===422 ? L("Please check your name and email.","Bitte prüf deinen Namen und deine E-Mail-Adresse.") : L("That didn't work. Please try again in a moment.","Das hat nicht geklappt. Bitte versuch es gleich noch einmal."))
      : L("That didn't work. Please try again in a moment.","Das hat nicht geklappt. Bitte versuch es gleich noch einmal.");
    if(e.code==="taken") refresh();
  }
}
'''
js = replace_between(js, 'async function reserve(w){', 'function ymd(d){', RESERVE)
# No calendar reminders (removed from scope).
js = cut(js, 'function ymd(d){', 'function loadJsPDF(){')
js = sub(js, '  const cl = calLinks(w,c,d);\n', '')
js = sub(js, '''function loadJsPDF(){
  if(window.jspdf) return Promise.resolve(window.jspdf);
  return new Promise((res,rej)=>{ const sc=document.createElement("script"); sc.src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"; sc.onload=()=>res(window.jspdf); sc.onerror=rej; document.head.appendChild(sc); });
}''', '''function loadJsPDF(){ return import("jspdf"); }''')
# canRelease per own reservation as reported by the manage function
js = sub(js, '''    ${canRelease(c)?`<button class="btn ghost full" id="relBtn2"''', '''    ${ownCanRelease(w,c)?`<button class="btn ghost full" id="relBtn2"''')
js = sub(js, 'function successHTML(w,c,again,deliv){', 'function ownCanRelease(w,c){ const t=S.tokens[w.code]; return canRelease(c) && (!t || t.canRelease!==false); }\nfunction successHTML(w,c,again,deliv){')

BIND = r'''  const pb=$("#pdfBtn"); if(pb) pb.onclick=async()=>{
    pb.disabled=true; const old=pb.textContent; pb.textContent=L("Preparing …","Wird erstellt …");
    try{
      const d=deliveryOf(c,(S.tokens[w.code]||{}).delivery);
      const buf=await makeLabelPdf(w,c,d);
      const url=URL.createObjectURL(new Blob([buf],{type:"application/pdf"}));
      const a=document.createElement("a"); a.href=url; a.download=`wunschbaum-nr-${w.code}.pdf`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 4000);
    }catch(e){ toast(L("The confirmation couldn't be created here.","Die Bestätigung konnte hier nicht erstellt werden.")); }
    pb.disabled=false; pb.textContent=old;
  };
  const tok=()=> (S.tokens[w.code]||{}).token;
  const patch=async(upd, msg)=>{
    try{
      const d = await api("manage", {token:tok(), action:"delivery", delivery:upd.delivery});
      S.tokens[w.code] = {...S.tokens[w.code], delivery:d.reservation.delivery, canRelease:d.reservation.can_release}; saveTokens();
      S.reservations[w.id]={...(S.reservations[w.id]||{}), delivery:d.reservation.delivery};
    }catch(e){
      if(e.status===404){ delete S.tokens[w.code]; saveTokens(); closeModal(); invalidLink(); refresh(); return; }
      toast(L("That didn't work – please try again.","Das hat nicht geklappt – bitte noch einmal versuchen.")); return;
    }
    openModal(successHTML(w,c,true,S.tokens[w.code].delivery)); bindSuccess(w,c); render(); if(msg) toast(msg);
  };
  document.querySelectorAll("[data-setdeliv]").forEach(b=>b.onclick=(e)=>{ e.preventDefault(); patch({delivery:b.dataset.setdeliv}, L("Delivery updated","Lieferweg geändert")); });
  const relFn=async()=>{
    const b=$("#relBtn")||$("#relBtn2"); if(b) b.disabled=true;
    try{
      await api("manage", {token:tok(), action:"release"});
      delete S.tokens[w.code]; saveTokens(); delete S.reservations[w.id];
      closeModal(); render(); toast(L("Reservation released – the wish is back on the tree.","Reservierung aufgehoben – der Wunsch hängt wieder am Baum.")); refresh();
    }catch(e){
      if(b) b.disabled=false; const y=$("#relYes"); if(y) y.disabled=false;
      if(e.status===404){ delete S.tokens[w.code]; saveTokens(); closeModal(); invalidLink(); refresh(); return; }
      toast(L("Couldn't release the reservation.","Die Reservierung konnte nicht aufgehoben werden."));
    }
  };
'''
js = replace_between(js, '  const pb=$("#pdfBtn"); if(pb) pb.onclick=async()=>{', '  const askRel=()=>{', BIND)

# The reference shows the donation count only in the donation panel (not on the card or in the pop-up).
js = sub(js, 'function symCount(c,gid){ return S.pledges.filter(p=>p.campaignId===c.id && (gid==="general" ? !p.giftId : p.giftId===gid)).length; }',
             'function symCount(c,gid){ return gid==="general" ? 0 : S.pledges.filter(p=>p.campaignId===c.id && p.giftId===gid).length; } // the reference shows the donation count only in the donation panel')

# ---------------- write ----------------
(root / 'src').mkdir(exist_ok=True)
(root / 'src/prototype.css').write_text('/* Lifted verbatim from docs/reference/prototype.html */\n' + css + '\n', encoding='utf-8')
(root / 'src/app.js').write_text(
    '// Wishing Tree page — the prototype\'s rendering, tree layout, strings and music (docs/reference/prototype.html),\n'
    '// with the data layer replaced by the Netlify functions. Do not reword any string here.\n'
    'export function startApp(){\n' + js.replace('(() => {\n', '', 1).rsplit('})();', 1)[0] + '}\n', encoding='utf-8')
(root / 'index.html').write_text('''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Weihnachtswunsch</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,800&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet">
</head>
<body>
''' + body + '''
<div id="root" hidden></div>
<script type="module" src="/src/main.jsx"></script>
</body>
</html>
''', encoding='utf-8')
print('ok', len(css), len(body), len(js))
