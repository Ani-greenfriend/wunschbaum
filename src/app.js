// Wishing Tree page — the prototype's rendering, tree layout, strings and music (docs/reference/prototype.html),
// with the data layer replaced by the Netlify functions. Do not reword any string here.
export function startApp(){
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad = n => String(n).padStart(3, "0");
const euro = v => (v === "" || v == null || isNaN(+v)) ? "" : new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(+v);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const store = { get(k){ try{return localStorage.getItem(k)}catch(e){return null} }, set(k,v){ try{localStorage.setItem(k,v)}catch(e){} } };
function toast(msg){ const t=$("#toast"); t.textContent=msg; t.classList.add("on"); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove("on"),2800); }
const YEAR = new Date().getFullYear();

const DEFAULT_PURPOSE = "For many children, the space under the tree stays empty. With a personal gift we're saying: you are seen – and your wish matters.";
const SH_RULES = "Clean, complete, working and without visible wear – the way you'd like to receive it yourself. Cuddly toys, cosmetics and hygiene products should always be new.";
const REGISTRY = [
  {g:"Germany – nationwide", items:[
    ["SOS-Kinderdorf","Children's villages and residential groups for children who can't live with their parents"],
    ["Die Arche – Kinder- und Jugendwerk","Drop-in centres with meals, homework help and activities in many cities"],
    ["Deutscher Kinderschutzbund","Local branches supporting children and families in difficult situations"],
    ["Deutsches Kinderhilfswerk","Supports disadvantaged children and local projects"],
    ["Deutscher Kinderhospizverein","Supports seriously ill children and their siblings"],
    ["Friedensdorf International","Medical help for injured and ill children from war and crisis regions"]]},
  {g:"Welfare associations – local facilities", items:[
    ["Caritas – child and youth services","Children's homes, residential groups and family centres in your area"],
    ["Diakonie – child and youth services","Children's homes, residential groups and family centres in your area"],
    ["AWO – child and youth services","Local facilities of the Arbeiterwohlfahrt"],
    ["Der Paritätische – member organisations","Many small, independent youth welfare providers"],
    ["DRK – child and youth services","Local facilities of the German Red Cross"]]},
  {g:"Netherlands", items:[
    ["Stichting Het Vergeten Kind","For children in youth care, foster families and shelters"],
    ["Nationaal Fonds Kinderhulp","For children growing up in poverty"],
    ["Leger des Heils","Salvation Army social support, including for families"]]},
  {g:"Close to you", items:[
    ["Children's home in your city","Best found via the local youth welfare office or the welfare associations"],
    ["Women's and children's shelter","Important: the address is confidential – always hand gifts over via you or the provider"],
    ["Other organisation","Already working with a facility? Just enter it below"]]}
];
const REG_FLAT = REGISTRY.flatMap(g=>g.items.map(i=>({name:i[0], desc:i[1], group:g.g})));
const EXAMPLE_SYM = [
  {title:"A warm winter outfit", amount:40, desc:"Jacket, hat and gloves for one child."},
  {title:"A festive Christmas meal", amount:25, desc:"A shared holiday dinner for the children and their carers."},
  {title:"School supplies for a year", amount:30, desc:"Backpack, notebooks and pens for a good start."}
];

/* ---------- state ---------- */
const S = {
  db:null, user:null, me:"me", isAdmin:false, canWrite:null, demo:false, dl:false, tokens:{}, pledged:false,
  campaigns:[], wishes:[], reservations:{}, secrets:{}, pledges:[], contacts:{}, myContact:null,
  cid: store.get("wb-cid"), lang: (()=>{ let q=""; try{ q=(new URLSearchParams(location.search).get("lang")||"").toLowerCase(); }catch(e){} if(q==="de"||q==="en"){ store.set("wb-lang",q); return q; } return store.get("wb-lang") || (/^de/i.test(navigator.language||"")?"de":"en"); })(), view:"tree", mode:"tree", loaded:false
};
function L(en,de){ return S.lang==="de" ? de : en; }
const DEFAULT_PURPOSE_DE = "Für viele Kinder bleibt der Platz unter dem Baum leer. Mit einem persönlichen Geschenk sagen wir: Du wirst gesehen – und dein Wunsch zählt.";
const SH_RULES_DE = "Sauber, vollständig, funktionstüchtig und ohne sichtbare Gebrauchsspuren – so, wie du es selbst gern bekommen würdest. Kuscheltiere, Kosmetik und Hygieneartikel bitte immer neu.";
function applyStatic(){
  document.documentElement.lang = S.lang;
  const h=(sel,en,de,i=0)=>{ const e=document.querySelectorAll(sel)[i]; if(e) e.innerHTML=L(en,de); };
  h(".brandtxt > span","Wishing Tree","Wunschbaum");
  h(".cd-box span","days","Tage",0); h(".cd-box span","hrs","Std.",1); h(".cd-box span","min","Min.",2);
  h(".cd-t","until<br>Christmas","bis<br>Weihnachten");
  const cd=$(".countdown"); if(cd) cd.setAttribute("aria-label",L("Countdown to Christmas","Countdown bis Weihnachten"));
  h("#viewtoggle button","🎄 Tree","🎄 Baum",0); h("#viewtoggle button","☰ List","☰ Liste",1);
  const dot=c=>`<i class="dot" style="background:var(${c})"></i>`;
  h("#legend span",dot("--paper")+"Open – tap &amp; reserve",dot("--paper")+"Frei – antippen &amp; reservieren",0);
  h("#legend span",dot("--gold")+"Already granted",dot("--gold")+"Schon vergeben",1);
  h("#legend span",dot("--sym")+"Money donation",dot("--sym")+"Geldspende",2);
  h(".rp-l","wishes granted","Wünsche erfüllt");
  [["Pick &amp; reserve a wish","Tap a wish on the tree","Wunsch aussuchen &amp; reservieren","Tippe auf einen Wunsch"],["Buy &amp; bag it","Number on the bag","Kaufen &amp; in die Tüte","Nummer an die Tüte"]].forEach((s,i)=>{ h(".rail-steps b",s[0],s[2],i); h(".rail-steps span",s[1],s[3],i); });
  h(".rail-steps b","Send or bring","Schicken oder bringen",2);
  h(".bg-head .eyebrow","Background","Hintergrund"); h(".bg-head h2","Why – and who it's for","Warum – und für wen");
  h(".purpose .eyebrow","Personal","Persönlich",1); h(".purpose h3","Why I'm doing this","Warum ich das mache",1);
  h(".purpose .eyebrow","Who we're collecting for","Für wen wir sammeln",0);
  h(".howto > .eyebrow","How it works","So funktioniert's"); h(".howto > h3","Three steps to a smile","Drei Schritte zu einem Lächeln");
  h("#step1","<b>Pick &amp; reserve a wish.</b> Pick a wish you would like to buy and reserve it, so nobody else can take it. <b>Download the info and label after reserving.</b> Tap the wish for a gift idea – just for inspiration, it doesn't have to be that exact product.<br><a href=\"#wishtree\" class=\"howlink\" data-totree>🎄 To the tree ↑</a>","<b>Wunsch aussuchen &amp; reservieren.</b> Suche dir einen Wunsch aus, den du gern erfüllen möchtest, und reserviere ihn, damit ihn niemand anderes nimmt. <b>Downloade die Infos und das Label nach dem Reservieren.</b> Ein Klick auf den Wunsch zeigt eine Geschenkidee – nur zur Inspiration, es muss nicht genau dieses Produkt sein.<br><a href=\"#wishtree\" class=\"howlink\" data-totree>🎄 Zum Baum ↑</a>");
  h(".wrapsec > .eyebrow","Gift bag tips","Tipps zur Geschenktüte"); h(".wrapsec > h3","Given with care – for the child and the planet","Mit Liebe verschenkt – für das Kind und den Planeten");
  const tips=[
    ["Gift bag, not wrapping paper", "Friedensdorf International checks every gift before it's handed over. So please don't wrap it – put it in a nice gift bag instead.", "Geschenktüte statt Papier", "Friedensdorf International prüft jedes Geschenk vor der Übergabe. Pack es deshalb bitte nicht in Papier, sondern in eine schöne Geschenktüte ein."],
    ["Reuse a bag", "A fabric bag, a tote or a gift bag you already have is perfect. Close it loosely with string or a ribbon – no tape.", "Tüte wiederverwenden", "Eine Stofftasche, ein Jutebeutel oder eine Geschenktüte, die du schon hast, ist ideal. Lose mit Schnur oder Schleife zubinden – nicht zukleben."],
    ["Label it clearly","Write the wish number and “Wishing Tree 2026” clearly on the gift bag (or tie a tag to it). That's how every gift finds the right child.","Gut beschriften","Wunschnummer und „Wishing Tree 2026“ gut sichtbar auf die Geschenktüte schreiben (oder einen Anhänger daran binden). So findet jedes Geschenk das richtige Kind."],
    ["Safe for little ones","Choose age-appropriate toys with the CE mark – and no small parts for the youngest children.","Sicher für die Kleinen","Wähle altersgerechtes Spielzeug mit CE-Zeichen – und keine Kleinteile für die Jüngsten."],
    ["Ready to play","If a toy needs batteries, add them. Nothing is sadder than a gift that can't be used on Christmas Eve.","Startklar","Braucht ein Spielzeug Batterien, leg sie dazu. Nichts ist trauriger als ein Geschenk, das an Heiligabend nicht funktioniert."],
    ["Ship smart","Reuse a box, fill gaps with paper instead of bubble wrap – or bundle your parcel with friends or colleagues.","Clever verschicken","Karton wiederverwenden, Lücken mit Papier statt Luftpolsterfolie füllen – oder mit Freund:innen oder Kolleg:innen gemeinsam ein Paket schicken."]];
  tips.forEach((t,i)=>{ h(".tip b",t[0],t[2],i); h(".tip p",t[1],t[3],i); });
  h("#footWho",`Wishing Tree – a private initiative by Anika Lerch · Contact: <a href="mailto:anikalerch@greenfriend.org">anikalerch@greenfriend.org</a>`,`Wunschbaum – eine private Initiative von Anika Lerch · Kontakt: <a href="mailto:anikalerch@greenfriend.org">anikalerch@greenfriend.org</a>`);
  h("#footPriv","Privacy","Datenschutz");
  h("#cta-text",`Do you have any questions? Feel free to get in touch by email <a href="mailto:anikalerch@greenfriend.org">anikalerch@greenfriend.org</a>, by phone <a href="tel:+31619523678">+31 6 1952 3678</a> or via WhatsApp <a href="https://wa.me/4915170052217" target="_blank" rel="noopener">+49 151 7005 2217</a>.`,`Hast du offene Fragen? Melde dich gern bei mir unter <a href="mailto:anikalerch@greenfriend.org">anikalerch@greenfriend.org</a>, telefonisch unter <a href="tel:+31619523678">+31 6 1952 3678</a> oder per WhatsApp unter <a href="https://wa.me/4915170052217" target="_blank" rel="noopener">+49 151 7005 2217</a>.`);
  h(".faq > .eyebrow","Questions &amp; answers","Fragen &amp; Antworten"); h(".faq > h3","Good to know","Gut zu wissen");
  document.querySelectorAll("#langSw button").forEach(b=>b.classList.toggle("on", b.dataset.l===S.lang));
  if(window._paintMusic) window._paintMusic();
}

/* ---------- data layer: Netlify functions (/api/tree, /api/reserve, /api/manage, /api/pledge) ---------- */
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
function showBanner(t){ const b=$("#banner"); b.textContent=t; b.hidden=false; }
function hideBanner(){ $("#banner").hidden=true; }

/* ---------- derived ---------- */
function curCampaign(){
  if(!S.campaigns.length) return null;
  return S.campaigns.find(c=>c.id===S.cid) || S.campaigns[0];
}
function campWishes(c){ return c ? S.wishes.filter(w=>w.campaignId===c.id).sort((a,b)=>String(a.code).localeCompare(String(b.code))) : []; }
function symOf(c){ return c && Array.isArray(c.symbolic) ? c.symbolic.filter(g=>g && g.title) : []; }
function symCount(c,gid){ return gid==="general" ? 0 : S.pledges.filter(p=>p.campaignId===c.id && p.giftId===gid).length; } // the reference shows the donation count only in the donation panel
function treeSyms(c){ const l=symOf(c).slice(); if(c && (c.bank||c.donateUrl)) l.push({id:"general", title:L("Money donation","Geldspende"), amount:"", desc:""}); return l; }
function pkgName(c){ const y=((c&&c.deadline)||"").slice(0,4) || YEAR; return (c&&L(c.labelName_en,c.labelName_de||c.labelName_en)) || ("Wishing Tree " + y); }
function refOf(c){ return L(c.donateRef, c.donateRef_de||c.donateRef) || ("Wishing Tree " + ((c.deadline||"").slice(0,4) || YEAR)); }
function usedOk(w,c){ return (w && (w.used===true||w.used===false)) ? w.used : (c && c.secondHand==="ok"); }
function byLine(c){ return L(`Christmas wishes from the children at ${c.org}.`,`Weihnachtswünsche der Kinder ${/^Friedensdorf/i.test(c.org||"")?"im":"von"} ${c.org}.`); }
function relUntil(c){ return (c && c.releaseUntil) || null; }
function canRelease(c){ const r=relUntil(c); return !r || berlinToday()<=r; }
function richText(t){ return String(t||"").split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean).map(p=>{ const m=p.match(/^##\s*(.+?)\n([\s\S]*)$/)||p.match(/^##\s*(.+)$/); return m ? `<h4>${esc(m[1])}</h4>${m[2]?`<p>${esc(m[2])}</p>`:""}` : `<p>${esc(p)}</p>`; }).join(""); }
function indepLine(c){ if(!c.company) return ""; const fd=/^Friedensdorf/i.test(c.org||""); return L(`A private initiative of ${c.company} together with ${c.org}.${(c.bank||c.donateUrl)?" All donations go directly to "+c.org+".":""}`,`Eine private Initiative von ${c.company} gemeinsam mit ${fd?"dem ":""}${c.org}.${(c.bank||c.donateUrl)?" Alle Spenden gehen direkt an "+(fd?"das ":"")+c.org+".":""}`); }
const VIEW_ALIAS = {baum:"tree", erstellen:"create", verwalten:"manage"};

/* ---------- UI binding ---------- */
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
function renderDonor(){
  const c = curCampaign();
  applyStatic();
  if(!c){
    $("#h-eyebrow").textContent="Wishing Tree";
    $("#h-title").innerHTML=L("Every tag – a <em>child's wish</em>.","Jeder Anhänger – ein <em>Kinderwunsch</em>.");
    $("#h-indep").hidden=true;
    setStats(0,0,null);
    ["tree","list","viewtoggle","legend","purpose","donate","faq","onlinedonate","rail","contactCta"].forEach(id=>$("#"+id).hidden=true);
    const e=$("#empty"); e.hidden=false;
    e.innerHTML = !S.loaded ? L(`<h2>The tree is being decorated …</h2><p>One moment.</p>`,`<h2>Der Baum wird geschmückt …</h2><p>Einen Moment.</p>`) :
      L(`<h2>The tree is still empty</h2><p>The tree is being prepared. Check back soon.</p>`,`<h2>Der Baum ist noch leer</h2><p>Er wird gerade vorbereitet. Schau bald wieder vorbei.</p>`);
    return;
  }
  ["empty"].forEach(id=>$("#"+id).hidden=true);
  ["viewtoggle","legend","purpose","faq","rail","contactCta"].forEach(id=>$("#"+id).hidden=false);
  const ws = campWishes(c);
  const resCount = ws.filter(w=>S.reservations[w.id]).length;
  $("#lg-sym").hidden = !treeSyms(c).length;
  $("#h-eyebrow").textContent = txt(c,"title")||L("Wishing Tree","Wunschbaum");
  $("#topOrg").innerHTML = `${L("for","für"+(/^Friedensdorf/i.test(c.org||"")?" das":""))} <b>${esc(c.org)}</b>`; $("#topOrg").hidden=false;
  $("#h-title").innerHTML = resCount>=ws.length && ws.length ? L(`Every wish has been <em>granted</em>. Thank you!`,`Alle Wünsche sind <em>erfüllt</em>. Danke!`) : L(`Every tag – a <em>child's wish</em>.`,`Jeder Anhänger – ein <em>Kinderwunsch</em>.`);
  $("#h-text").innerHTML = `${L(`Pick a wish, buy the gift and send it – to bring a smile to a child at <b>${esc(c.org)}</b>.`,`Suche dir einen Wunschanhänger aus, besorg das Geschenk und schick es auf die Reise – für einen kleinen Glücksmoment ${/^Friedensdorf/i.test(c.org||"")?"im":"bei"} <b>${esc(c.org)}</b>.`)} <a href="#howto" class="howlink" id="howLink">${L("How it works","So funktioniert's")} ↓</a>`;
  $("#howLink").onclick=e=>{ e.preventDefault(); const t=$("#howto"); if(t) t.scrollIntoView({behavior:"smooth",block:"start"}); };
  $("#h-indep").hidden = true;
  $("#p-thanks").textContent = c.company ? L(`Thank you for taking part, ${c.company.split(" ")[0]}`,`Danke für Eure Teilnahme, ${c.company.split(" ")[0]}`) : ""; $("#p-thanks").hidden = !c.company;

  setStats(ws.length, resCount, c.deadline);

  $("#p-text").textContent = txt(c,"purposeText") || L(DEFAULT_PURPOSE, DEFAULT_PURPOSE_DE);
  $("#p-info").innerHTML = "";
  $("#fw-title").textContent = c.org;
  { const fd=/^Friedensdorf/i.test(c.org||""), who=deliveryOptions(c).length>1 ? L(`to ${organiserName(c)} or ${c.org}`,`an ${organiserName(c)} oder ${fd?"das ":""}${c.org}`) : ""; $("#railDl").textContent = (who?who+" ":"") + (c.deadline ? L("by ","bis ")+shortDate(c.deadline) : L("before the deadline","vor der Frist")); $("#railDl").textContent = $("#railDl").textContent.charAt(0).toUpperCase()+$("#railDl").textContent.slice(1); }
  const opts = deliveryOptions(c);
  const budget = esc(c.budget||"€20–30");
  $("#step2").innerHTML = L(`<b>Buy the gift &amp; put it in a gift bag.</b> Max. ${budget}, packed loosely in a gift bag (Friedensdorf checks every gift), with the wish number clearly on it. A Christmas note for the child is very welcome.`,`<b>Geschenk kaufen &amp; in eine Geschenktüte einpacken.</b> Max. ${budget}, lose in eine Geschenktüte gepackt (das Friedensdorf prüft jedes Geschenk), Wunschnummer gut sichtbar darauf. Ein Weihnachtsgruß für das Kind ist herzlich willkommen.`);
  const dl = c.deadline ? Math.ceil((new Date(c.deadline+"T23:59:59")-new Date())/864e5) : null;
  const dlTxt = c.deadline ? L(`It needs to arrive by <b>${esc(shortDate(c.deadline))}</b>`,`Es muss bis <b>${esc(shortDate(c.deadline))}</b> ankommen`)+(dl>=0?` <span class="dl-inl">(${L(dl===1?"1 day left":dl+" days left",dl===1?"noch 1 Tag":"noch "+dl+" Tage")})</span>`:"")+"." : L("It just needs to arrive in time.","Hauptsache, es kommt rechtzeitig an.");
  $("#step3").innerHTML = L(`<b>Send or bring it.</b> Hand the gift to ${esc(organiserName(c).split(" ")[0])} in person – or post it in a parcel to ${esc(c.org&&/^Friedensdorf/i.test(c.org)?"Friedensdorf":c.org)} with the label on the outside. `,`<b>Schicken oder bringen.</b> Gib das Geschenk persönlich bei ${esc(organiserName(c).split(" ")[0])} ab – oder schick es im Paket an ${esc(c.org&&/^Friedensdorf/i.test(c.org)?"das Friedensdorf":c.org)}, mit dem Paketlabel außen drauf. `)+dlTxt+`
    <details class="fold"><summary>${opts.length>1?L("Two ways to get it there","Zwei Wege zum Ziel"):L("How to get it there","So kommt es an")}</summary><ul class="ways">${opts.map((o,i)=>`<li><b>${opts.length>1?(i?"Option B":"Option A")+" – ":""}${esc(o.title)}</b><span>${esc(o.id==="direct"?L(`Post it straight to their address – ideal if you don't live nearby.`,`Schick es direkt an ihre Adresse – ideal, wenn du nicht in der Nähe wohnst.`):L(`Hand it over in person to ${organiserName(c)}, who brings all gifts to ${c.org} together.`,`Übergib es persönlich an ${organiserName(c)} – alle Geschenke werden dann gesammelt zu ${c.org} gebracht.`))}</span>${o.where?`<span class="waddr">${esc(o.where).replace(/\n/g,"<br>")}</span>`:""}</li>`).join("")}</ul></details>`;
  $("#fw-text").innerHTML = richText(txt(c,"forWhom") || defaultForWhom(c.org, c.orgType));
  { const web = c.orgWeb || (/^Friedensdorf/i.test(c.org||"")?"https://www.friedensdorf.de":""), m=$("#fw-more");
    if(web){ const host=web.replace(/^https?:\/\/(www\.)?/,"").replace(/\/$/,""); m.innerHTML=`${L("Want to know more?","Wenn du mehr wissen möchtest:")} <a href="${esc(web)}" target="_blank" rel="noopener">${esc(host)}</a>`; m.hidden=false; } else m.hidden=true; }
  const ages = ws.map(w=>+w.age).filter(Boolean);
  const lo=Math.min(...ages), hi=Math.max(...ages);
  $("#fw-info").innerHTML = ws.length ? `<span class="chip">👧 ${ws.length} ${ws.length===1?L("child","Kind"):L("children","Kinder")}${ages.length?` · ${lo===hi?lo:lo+"–"+hi} ${L("years","Jahre")}`:""}</span>` : "";
  renderDonate(c); renderFaq(c); renderOnline(c);

  const isTree = S.mode==="tree";
  $("#tree").hidden = !isTree; $("#list").hidden = isTree; $("#wishtree").classList.toggle("listmode", !isTree);
  if(isTree) renderTree(); else renderList(ws, c);
  const shown=treeWishes(c).length, openN=ws.filter(w=>!S.reservations[w.id]).length;
  const tn=$("#treeNote"); if(tn){ const more=isTree && ws.length>shown && openN>0;
    tn.hidden=!more;
    if(more) tn.innerHTML=`🎁 ${L(`${openN} still waiting – new tags move up as soon as one is taken.`,`${openN} warten noch – neue Anhänger rücken nach, sobald einer vergeben ist.`)} <button class="linkbtn" id="seeAll">${L("See all wishes","Alle Wünsche ansehen")} →</button>`;
    const sa=$("#seeAll"); if(sa) sa.onclick=()=>{ const b=document.querySelector('#viewtoggle button[data-m="list"]'); if(b) b.click(); }; }
  const ad=$("#allDone"); if(ad){ const full = ws.length>0 && openN===0; ad.hidden=!full;
    if(full){ const canGive=!!(c.bank||c.donateUrl);
      ad.innerHTML=`<div class="ad-t">🎉 ${L("Every wish has been granted!","Alle Wünsche wurden erfüllt!")}</div><p>${L(`Thank you so much to everyone who took part.${canGive?` You can still support ${/^Friedensdorf/i.test(c.org||"")?"Friedensdorf":esc(c.org)} with a donation.`:""}`,`Ganz herzlichen Dank an alle, die mitgemacht haben.${canGive?` Du kannst ${/^Friedensdorf/i.test(c.org||"")?"das Friedensdorf":esc(c.org)} trotzdem mit einer Spende unterstützen.`:""}`)}</p>${canGive?`<button class="btn red" id="adDonate">♥ ${L("Donate to","An")} ${L("",/^Friedensdorf/i.test(c.org||"")?"das ":"")}${esc(c.org)}${L(""," spenden")}</button>`:""}`;
      const db=$("#adDonate"); if(db) db.onclick=()=>openSym("general"); } }
}
function giftOf(w){ return (S.lang!=="de" && w.gift_en) ? w.gift_en : w.gift; }
function normGender(v){ v=String(v||"").trim().toLowerCase(); if(/^(w|f|g|m(ä|ae)dchen|maedchen|girl|female|weiblich|meisje)$/.test(v)) return "girl"; if(/^(m|j|b|junge|boy|male|m(ä|ae)nnlich|jongen)$/.test(v)) return "boy"; return ""; }
function genderWord(w){ return w.gender==="girl"?L("girl","Mädchen"):w.gender==="boy"?L("boy","Junge"):""; }
function genderIcon(w){ return w.gender==="boy"?"👦":w.gender==="girl"?"👧":"🧒"; }
function txt(c,k){ return (S.lang==="de" && c[k+"_de"]) ? c[k+"_de"] : c[k]; }
function fmtDate(d){ try{ return new Date(d+"T12:00:00").toLocaleDateString(S.lang==="de"?"de-DE":"en-GB",{day:"numeric",month:"long",year:"numeric"}); }catch(e){ return d; } }
function shortDate(d){ return fmtDate(d).replace(/ \d{4}$/,""); }
function setStats(total,res,deadline){
  $("#s-total").textContent=total; $("#s-res").textContent=res;
  const pct = total? Math.round(res/total*100):0;
  requestAnimationFrame(()=>$("#s-bar").style.width = pct+"%");
  tickCountdown();
}
function tickCountdown(){
  const now=new Date(); let xmas=new Date(now.getFullYear(),11,25);
  if(now>new Date(now.getFullYear(),11,26)) xmas=new Date(now.getFullYear()+1,11,25);
  let ms=Math.max(0,xmas-now); const d=Math.floor(ms/864e5); ms-=d*864e5; const h=Math.floor(ms/36e5); ms-=h*36e5; const m=Math.floor(ms/6e4);
  const set=(id,v)=>{ const e=$("#"+id); if(e) e.textContent=String(v).padStart(2,"0"); };
  set("cd-d",d); set("cd-h",h); set("cd-m",m);
}
setInterval(tickCountdown, 30000);
function defaultForWhom(org, type){
  const reg = REG_FLAT.find(o=>o.name===type) || REG_FLAT.find(o=>o.name===org);
  if(S.lang==="de") return `Die Kinder, für die wir sammeln, werden von ${org||"der Organisation"} begleitet. Mit einem persönlichen Geschenk zeigen wir ihnen, dass an sie gedacht wird.`;
  const what = reg && reg.desc && !/Other|found via|confidential/.test(reg.desc) ? ` In short: ${reg.desc.charAt(0).toLowerCase()+reg.desc.slice(1)}.` : "";
  return `The children we're collecting for are supported by ${org||"the organisation"}.${what} With a personal gift we show them that someone is thinking of them.`;
}

/* ---------- money donations ---------- */
function pledgeDocId(c, gid){ return (c.id+"_"+(gid||"general")+"_"+String(S.me||"anon")+"_"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)).replace(/[^A-Za-z0-9_\-.~:@+]/g,"-").slice(0,190); }
function bankBoxHTML(c, ref){
  const iban=(String(c.bank||"").match(/[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?/)||[""])[0].trim();
  return `${c.bank?`<div class="bank"><div class="bank-t">${esc(c.bank).replace(/\n/g,"<br>")}</div><button class="mini light" data-copy="${esc(iban||c.bank)}">${iban?L("Copy IBAN","IBAN kopieren"):L("Copy","Kopieren")}</button></div>`:""}
    <div class="bank"><div class="bank-t"><span style="opacity:.7;font-size:12px">${L("Payment reference","Verwendungszweck")}</span><br><b>${esc(ref)}</b></div><button class="mini light" data-copy="${esc(ref)}">${L("Copy","Kopieren")}</button></div>`;
}
function bindCopies(root){ root.querySelectorAll("[data-copy]").forEach(b=>b.onclick=async()=>{ try{ await navigator.clipboard.writeText(b.dataset.copy); toast(L("Copied","Kopiert")); }catch(e){ toast(L("Copying isn't possible here","Kopieren ist hier nicht möglich")); } }); }
function renderDonate(c){
  const d=$("#donate");
  if(!c.donateUrl && !c.bank){ d.hidden=true; return; }
  d.hidden=false;
  const n = S.pledges.filter(p=>p.campaignId===c.id).length;
  const mine = S.pledged;
  const canW = S.demo || S.canWrite!==false;
  const hasSym = symOf(c).length>0;
  d.innerHTML = `<div class="panel donate">
    <div><div class="eyebrow">${L("Rather give money?","Lieber Geld spenden?")}</div>
    <h3>${L("No time for gift shopping?","Keine Zeit zum Geschenke kaufen?")}</h3>
    <p>${L(`You can also donate directly to ${esc(c.org)}${hasSym?" – or pick one of the red symbolic gifts on the tree":""}. Every amount helps.`,`Du kannst auch direkt an ${esc(c.org)} spenden${hasSym?" – oder eines der roten symbolischen Geschenke am Baum wählen":""}. Jeder Betrag hilft.`)}${c.company?"*":""}</p>
    <div class="pledgecount">💛 <b>${n}</b> ${L(n===1?"donation so far":"donations so far",n===1?"Spende bisher":"Spenden bisher")} <span>${L("(as reported by donors)","(laut Angaben der Spender:innen)")}</span></div></div>
    <div class="donate-act">
      ${c.bank ? bankBoxHTML(c, refOf(c)) : `<p style="font-size:14px;color:#cfdcd4">${L("You'll find the organisation's donation page at the very bottom of this page.","Die Spendenseite der Organisation findest du ganz unten auf dieser Seite.")}</p>`}
      ${canW ? `${mine ? `<div class="pledged">✓ ${L("Thank you for your donation!","Danke für deine Spende!")}</div>`:""}
                <button class="btn ghost" id="pledgeBtn" style="color:var(--cream)">✓ ${mine?L("Report another donation","Weitere Spende melden"):L("I've donated","Ich habe gespendet")}</button>` : ""}
    </div>
    ${c.company?`<p class="disclaimer">* ${esc(indepLine(c))}</p>`:""}</div>`;
  bindCopies(d);
  const pb=$("#pledgeBtn"); if(pb) pb.onclick=()=>openPledge(c, null);
}
function renderOnline(c){
  const o=$("#onlinedonate");
  if(!c.donateUrl){ o.hidden=true; return; }
  o.hidden=false;
  o.innerHTML = `${L("Prefer to donate online?","Lieber online spenden?")} <a href="${esc(c.donateUrl)}" target="_blank" rel="noopener">${L(`${esc(c.org)} donation page ↗`,`Spendenseite von ${esc(c.org)} ↗`)}</a>`;
}
function openPledge(c, g){
  openModal(`<div class="bigtag ${g?"symtag":""}"><div class="no">${g?L("SYMBOLIC GIFT 💛","SYMBOLISCHES GESCHENK 💛"):L("MONEY DONATION 💛","GELDSPENDE 💛")}</div>
    <div class="w" style="font-size:26px">${L("Thank you for donating!","Danke für deine Spende!")}</div>
    <p class="note" style="margin-bottom:6px">${L("Let us know about your donation so we can see how many people took part. We don't need the amount.","Gib uns kurz Bescheid, damit wir sehen, wie viele mitgemacht haben. Den Betrag brauchen wir nicht.")}</p>
    ${contactFieldsHTML(false)}
    <button class="btn red full" id="plOk">${L("Report donation","Spende melden")}</button><div class="err" id="plErr"></div></div>`);
  S.formOpenedAt = Date.now();
  $("#plOk").onclick=async()=>{
    const ct=readContact(false); if(ct.error){ $("#plErr").textContent=ct.error; return; }
    const b=$("#plOk"); b.disabled=true;
    try{
      await api("pledge", {name:ct.name, email:ct.email, consent:ct.ok, website:($("#cWeb")?.value||""), t:Date.now()-(S.formOpenedAt||Date.now())});
      S.pledged=true; closeModal(); confetti(); toast(L("Thank you! 💛","Danke! 💛")); refresh();
    }catch(e){ b.disabled=false; $("#plErr").textContent = L("That didn't work – please try again.","Das hat nicht geklappt – bitte versuch es noch einmal."); }
  };
}

/* ---------- FAQ ---------- */
function renderFaq(c){
  const due = c.deadline ? fmtDate(c.deadline) : L("the stated date","zum angegebenen Termin");
  const sym = symOf(c).length>0;
  const opts = deliveryOptions(c).map(o=>`${o.title.charAt(0).toLowerCase()+o.title.slice(1)} (${o.where})`).join(L(", or ",", oder "));
  const de = S.lang==="de";
  const q = de ? [
    ["Wer bekommt die Geschenke?", `Kinder, die von ${c.org} betreut werden. Die Organisation hat die Wünsche gesammelt und sorgt dafür, dass jedes Geschenk bei den Kindern ankommt. Die Geschenke werden zwischen dem 26. und 29. Dezember übergeben.`],
    ["Warum sehe ich keinen Namen?", "Zum Schutz der Kinder. Die Wunschnummer reicht völlig – die Organisation weiß, zu welchem Kind sie gehört."],
    ["Wie viel sollte ein Geschenk kosten?", `Maximal ${c.budget||"€20–30"}. Bitte nicht darüber, damit es zwischen den Kindern fair bleibt.`],
    ["Kann ich das Geschenk direkt bei einem Onlineshop bestellen und liefern lassen?", c.shipTo ? `Ja, das geht. Gib als Lieferadresse ${c.shipTo} an. Wichtig: Füge über die Geschenkoption bzw. Geschenknachricht des Shops eine Notiz mit „${pkgName(c)}“ und deiner Wunschnummer hinzu – zum Beispiel „Nr. 007 · ${pkgName(c)}“. Ohne diese Notiz kann das Geschenk leider keinem Kind zugeordnet werden.` : `Ja, das geht grundsätzlich – melde dich bitte vorher beim Orga-Team, damit wir die Lieferadresse und die Zuordnung klären.`],
    ["Muss ich genau das verlinkte Produkt kaufen?", "Nein. Der Link ist nur eine Inspiration. Du kannst gern etwas Ähnliches kaufen – zum Beispiel eine andere Marke oder ein anderes Modell –, solange es zum Wunsch passt und im Budget bleibt."],
    ["Wie packe und beschrifte ich das Geschenk?", `Du musst dein Geschenk NICHT zwingend einpacken, im Idealfall nutzt du eine Weihnachtstüte. Die Mitarbeitenden vom Friedensdorf müssen vor der Vergabe nämlich prüfen, ob das richtige Geschenk auch das richtige Kind erreicht. Wichtig ist, außen gut sichtbar die Wunschnummer und „${pkgName(c)}“ draufzuschreiben – zum Beispiel „Nr. 007 · ${pkgName(c)}“. Bitte nicht draufschreiben, was drin ist.`],
    ["Wann und wohin geht mein Geschenk?", `Beim Reservieren wählst du: ${opts}. Bitte schick die Geschenke bis ${due} los.`],
    ...(/Dinslaken/i.test(c.shipTo||"") ? [["Warum geht das Paket nach Dinslaken und nicht nach Oberhausen?", `In Dinslaken ist die Zentrale von Friedensdorf International. Dort kommen alle Pakete an und werden rechtzeitig in den nahegelegenen Heimbereich nach Oberhausen gebracht. Deshalb sind der Betreff „${pkgName(c)}“ und die Wunschnummer außen auf der Verpackung so wichtig – nur so landet jedes Geschenk beim richtigen Kind.`]] : []),
    ["Ich wohne nicht in der Nähe – kann ich trotzdem mitmachen?", c.shipTo ? `Ja! Wähle beim Reservieren „Direkt an ${c.org} schicken“ und schick dein Paket an: ${c.shipTo}. Bitte so losschicken, dass es bis ${due} ankommt.` : "Ja – melde dich einfach beim Orga-Team, dann klären wir den Versand."],
    ...(sym ? [["Was sind die roten Anhänger am Baum?", `Symbolische Geschenke. Statt ein Geschenk zu kaufen, spendest du den angegebenen Betrag an ${c.org} – er hilft dort, wo er gerade am meisten gebraucht wird. Symbolische Geschenke kann man beliebig oft geben.`]] : []),
    ["Kann ich stattdessen Geld spenden?", (c.donateUrl||c.bank) ? `Ja. ${c.bank?`Bitte nutze den Namen, die IBAN und den Verwendungszweck „${refOf(c)}“ aus dem Spendenkasten oben.`:"Bitte nutze den Spendenlink oben."}` : "Dieser Wunschbaum sammelt Geschenke. Wenn du lieber Geld spenden möchtest, wende dich bitte direkt an die Organisation."],
    ["Kann ich mehrere Wünsche erfüllen?", "Sehr gern! Reserviere einfach weitere Anhänger – am besten, nachdem alle die Chance hatten, einen auszuwählen."],
    ["Wie komme ich wieder an meine Reservierung?", `Tippe am Baum auf deinen gelben Anhänger. Auf dem Gerät, mit dem du reserviert hast, siehst du sofort alle Details. Auf einem anderen Gerät gibst du im Kasten „Ist das dein Wunsch?“ die E-Mail-Adresse ein, mit der du reserviert hast – passen Wunsch und E-Mail zusammen, siehst du deine Details und kannst die Bestätigung erneut herunterladen. Andere sehen nur, dass der Wunsch vergeben ist.`],
    ["Ich kann meinen Wunsch doch nicht erfüllen – was nun?", `Kein Problem: Öffne deine Reservierung wie oben beschrieben und tippe ${relUntil(c)?`bis zum ${fmtDate(relUntil(c))} `:""}auf „Reservierung aufheben“. Dann hängt der Wunsch wieder am Baum und jemand anderes kann ihn übernehmen. Du kannst dich auch direkt bei mir melden unter anikalerch@greenfriend.org – ich sorge dafür, dass die Lücke bis Weihnachten gefüllt wird.`],
    ["Was passiert mit meinen Daten?", "Für ein Geschenk brauchen wir deinen Namen und deine E-Mail-Adresse, damit ich dir eine Erinnerung und eine Dankes-E-Mail schicken kann. Bei Geldspenden sind die Angaben freiwillig. Nur ich sehe sie – sonst niemand."]
  ] : [
    ["Who receives the gifts?", `Children supported by ${c.org}. The organisation collected the wishes and makes sure every gift reaches the children. The gifts will be handed over between 26 and 29 December.`],
    ["Why can't I see a name?", "To protect the children. The wish number is all that's needed – the organisation knows which child it belongs to."],
    ["How much should a gift cost?", `Max. ${c.budget||"€20–30"}. Please don't go above it, so it stays fair between the children.`],
    ["Can I order the gift from an online shop and have it delivered directly?", c.shipTo ? `Yes, that works. Use ${c.shipTo} as the delivery address. Important: add a note with "${pkgName(c)}" and your wish number using the shop's gift option or gift message – for example "No. 007 · ${pkgName(c)}". Without this note, the gift can't be matched to a child.` : `Yes, that generally works – please get in touch with the organiser first to sort out the delivery address and how it gets matched to a child.`],
    ["Do I have to buy the exact product in the link?", "No. The link is just for inspiration. Feel free to buy something similar – another brand or model, for example – as long as it matches the wish and stays within the budget."],
    ["How do I pack and label the gift?", `You do NOT have to wrap your gift – ideally, use a Christmas gift bag. Before handing out the gifts, the Friedensdorf team needs to check that the right gift reaches the right child. What matters is that you write the wish number and "${pkgName(c)}" clearly on the outside – for example "No. 007 · ${pkgName(c)}". Please don't write what's inside.`],
    ["When and where does my gift go?", `When you reserve, you choose: ${opts}. Please send the gifts by ${due}.`],
    ...(/Dinslaken/i.test(c.shipTo||"") ? [["Why does the parcel go to Dinslaken and not to Oberhausen?", `Dinslaken is the headquarters of Friedensdorf International. All parcels arrive there and are brought in good time to the nearby children's home in Oberhausen. That's why the reference "${pkgName(c)}" and the wish number on the outside of the package matter so much – it's how each gift reaches the right child.`]] : []),
    ["I'm not nearby – can I still take part?", c.shipTo ? `Yes! When reserving, choose "send it directly to ${c.org}" and post your package to: ${c.shipTo}. Please send it so it arrives by ${due}.` : "Yes – please get in touch with the organiser about posting your gift."],
    ...(sym ? [["What are the red cards on the tree?", `They're symbolic gifts. Instead of buying a present, you donate the amount shown to ${c.org}, and it goes where it's needed most. Symbolic gifts can be given as often as you like.`]] : []),
    ["Can I donate money instead?", (c.donateUrl||c.bank) ? `Yes. ${c.bank?`Please use the name, IBAN and payment reference "${refOf(c)}" shown above in the donation box.`:"Please use the donation link above."}` : "This Wishing Tree collects gifts. If you'd rather donate money, please contact the organisation directly."],
    ["Can I grant more than one wish?", "Absolutely! Just reserve more tags – ideally once everyone has had a chance to pick one."],
    ["How do I get back to my reservation?", `Tap your yellow tag on the tree. On the device you reserved with, you'll see all the details straight away. On another device, enter the email address you reserved with in the box "Is this your wish?" – if wish and email match, you'll see your details and can download the confirmation again. Everyone else only sees that the wish is taken.`],
    ["I can't grant my wish after all – what now?", `No problem: open your reservation as described above and ${relUntil(c)?`until ${fmtDate(relUntil(c))}, `:""}tap "Release reservation". The wish goes back on the tree so someone else can take it. You can also reach out to me directly at anikalerch@greenfriend.org – I'll make sure the gap is filled before Christmas.`],
    ["What happens to my data?", "For a gift we need your name and email, so I can reach out to you with a reminder and a thank-you email. For money donations they're optional. Only I can see them – nobody else."]
  ];
  $("#faqList").innerHTML = q.map(([a,b])=>`<details class="qa"><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join("");
}

/* ---------- tree ---------- */
function envelope(y){
  let hw=0;
  if(y>=150&&y<=400) hw=Math.max(hw,(y-118)/287*180);
  if(y>=270&&y<=640) hw=Math.max(hw,(y-250)/395*270);
  if(y>=430&&y<=890) hw=Math.max(hw,(y-420)/485*360);
  return hw;
}
function positions(n){
  if(!n) return {pts:[],s:100};
  const wide = innerWidth<600; // phone: bigger tags, spread out to the branch tips
  if(wide && n<=14){ // phone: fixed slots – outer tags hang right from the branch tips
    const SLOTS=[[500,120],[340,300],[660,300],[500,420],[180,500],[820,500],[330,610],[670,610],[500,730],[130,720],[870,720],[300,850],[700,850],[500,960]];
    return {pts:SLOTS.slice(0,n).map(([x,y])=>({x,y})), s:162};
  }
  if(!wide){ // laptop, few wishes: roomy rows without overlap (as long as tags stay large)
    for(let s=150;s>=104;s-=4){
      const rows=[]; let total=0;
      for(let y=175; y<=860; y+=s*1.12){ const hw=envelope(y+s*0.5)*0.95 - s*0.4; if(hw<0) continue; const cnt=Math.floor((2*hw)/s)+1; rows.push({y,cnt,hw}); total+=cnt; }
      if(total<n) continue;
      let extra=total-n; const take=rows.map(r=>r.cnt);
      while(extra>0){ let k=0; for(let i=1;i<take.length;i++) if(take[i]/rows[i].cnt>=take[k]/rows[k].cnt && take[i]>0) k=i; take[k]--; extra--; }
      const pick=[]; rows.forEach((r,i)=>{ const c=take[i]; if(!c) return; const gap=c>1?Math.min(s*1.25,(2*r.hw)/(c-1)):0; const start=500-((c-1)*gap)/2; for(let j=0;j<c;j++) pick.push({x:start+j*gap,y:r.y}); });
      return {pts:pick,s};
    }
  }
  if(!wide){ // laptop, many wishes: use the whole green of the tree; rows overlap a little and interleave like hanging ornaments
    for(let s=150;s>=60;s-=3){
      const G=s*1.22, rows=[];
      for(let y=150; y<=885; y+=s*0.86){
        const hw=envelope(y+s*0.7)*0.98 - s*0.3; if(hw<0) continue;
        let cnt=Math.floor((2*hw)/G)+1;
        rows.push({y,cnt});
      }
      let total=rows.reduce((a,r)=>a+r.cnt,0);
      if(total<n) continue;
      const take=rows.map(r=>r.cnt); let extra=total-n;
      while(extra>0){ let k=0; for(let i=1;i<take.length;i++) if(take[i]/rows[i].cnt>=take[k]/rows[k].cnt && take[i]>0) k=i; take[k]--; extra--; }
      const pick=[]; rows.forEach((r,i)=>{ const c=take[i]; if(!c) return; const o=(i%2)*G/2; const k0=-Math.floor((c-1+(i%2))/2); for(let j=0;j<c;j++) pick.push({x:500+o+G*(k0+j),y:r.y}); });
      return {pts:pick,s};
    }
  }
  for(let s=(wide?128:150);s>=46;s-=4){
    const rows=[]; let total=0;
    for(let y=(wide?175:150); y<=(wide?800:880); y+=s*(wide?1.45:1.06)){
      const hw = wide ? Math.min(420, envelope(y+s*0.3)*1.25) : envelope(y+s*0.6)*0.97 - s*0.33;
      if(hw<0) continue;
      const cnt = Math.floor((2*hw)/s)+1; rows.push({y,cnt,hw}); total+=cnt;
    }
    if(total>=n){
      // fill rows evenly: remove the surplus spots one by one from the currently fullest rows, keep every row centred
      let extra=total-n; const take=rows.map(r=>r.cnt);
      while(extra>0){ let k=0; for(let i=1;i<take.length;i++) if(take[i]/rows[i].cnt>=take[k]/rows[k].cnt && take[i]>0) k=i; take[k]--; extra--; }
      const pick=[]; rows.forEach((r,i)=>{ const c=take[i]; if(!c) return; const gap= wide ? (c>1 ? Math.min(s*1.75, (2*r.hw)/(c-1)) : 0) : (c>1 ? Math.min(s*1.18, (2*r.hw)/(c-1)) : 0); const start=500-((c-1)*gap)/2; for(let j=0;j<c;j++) pick.push({x:start+j*gap,y:r.y}); });
      return {pts:pick,s};
    }
  }
  const pts=[]; for(let i=0;i<n;i++) pts.push({x:500,y:200+i}); return {pts,s:46};
}
let lightsDrawn=false;
function drawLights(){
  if(lightsDrawn) return; lightsDrawn=true;
  const g=$("#lights"); let h="";
  [[350,330,650,300,40],[270,540,740,500,56],[190,800,820,760,70]].forEach(([x1,y1,x2,y2,sag],gi)=>{
    const pts=[];
    for(let t=0;t<=1.0001;t+=1/14){ pts.push([x1+(x2-x1)*t, y1+(y2-y1)*t+Math.sin(Math.PI*t)*sag]); }
    h+=`<path d="M${pts.map(p=>p.join(" ")).join(" L")}" stroke="rgba(230,180,80,.45)" stroke-width="2" fill="none"/>`;
    pts.forEach((p,i)=>{ const col=["#ffd98a","#ff8a7a","#fff3c9","#9fe0b8"][(i+gi)%4];
      h+=`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${col}" class="twinkle" style="animation-delay:${((i*0.37+gi)%2.4).toFixed(2)}s"/>`; });
  });
  g.innerHTML=h;
}
function treeCap(){ return innerWidth<600 ? 13 : Infinity; } // phone: 12 wishes + donation, the rest move up; laptop: all wishes
function treeWishes(c){
  // open wishes first (in number order), own reservations always; fill remaining room with already granted ones (newest numbers last)
  const all=campWishes(c), cap=Math.max(1,treeCap()-treeSyms(c).length); if(cap>=all.length) return all;
  const mine=all.filter(w=>{ const r=S.reservations[w.id]; return r && S.me && r.by===S.me; });
  const open=all.filter(w=>!S.reservations[w.id]);
  const taken=all.filter(w=>S.reservations[w.id] && !mine.includes(w));
  // mix girls and boys: take open wishes alternately girl/boy (each in number order), so the phone tree is balanced
  const room=Math.max(0,cap-mine.length), gs=open.filter(w=>w.gender==="girl"), bs=open.filter(w=>w.gender==="boy"), os=open.filter(w=>w.gender!=="girl"&&w.gender!=="boy");
  const mix=[]; for(let i=0; mix.length<open.length; i++){ if(gs[i]) mix.push(gs[i]); if(bs[i]) mix.push(bs[i]); if(os[i]) mix.push(os[i]); }
  let pick=[...mine, ...mix.slice(0, room)];
  if(pick.length<cap) pick=pick.concat(taken.slice(-(cap-pick.length)));
  return pick; // keeps the girl/boy alternation on the phone tree
}
function treeItems(c){
  const ws=treeWishes(c), sy=treeSyms(c);
  const N = ws.length + sy.length; const slots = new Array(N).fill(null);
  sy.forEach((g,k)=>{ let i=Math.min(N-1,Math.floor((k+0.5)*N/sy.length)); while(slots[i]) i=(i+1)%N; slots[i]={sym:g}; });
  let wi=0; for(let i=0;i<N;i++) if(!slots[i]) slots[i]={wish:ws[wi++]};
  return slots;
}
function renderTree(){
  drawLights();
  const c=curCampaign(); if(!c) return;
  const items=treeItems(c);
  const {pts,s}=positions(items.length);
  const wPct = (s*0.8)/10;
  $("#tags").innerHTML = items.map((it,i)=>{
    const p=pts[i]; const pos=`left:${p.x/10}%;top:${p.y/10.6}%;width:${wPct}%;animation-delay:${-(i*0.61%4.5).toFixed(2)}s`;
    if(it.sym){ const g=it.sym, n=symCount(c,g.id);
      return `<button class="tag sym" data-sym="${esc(g.id)}" style="${pos}" aria-label="${L("Symbolic gift","Symbolisches Geschenk")}: ${esc(g.title)}">
        <span class="card">${g.id==="general"?`<span class="no">♥ ${L("DONATION","SPENDE")}</span><span class="bigheart">♥</span>`:`<span class="no">♥ ${L("GIFT","GESCHENK")}</span><span class="w">${esc(g.title)}</span><span class="amt">${euro(g.amount)}</span><span class="a">${n?L(`given ${n}×`,`${n}× geschenkt`):""}</span>`}</span></button>`; }
    const w=it.wish; const r=S.reservations[w.id]; const mine = r && S.me && r.by===S.me;
    const pop = S._popped && S._popped.includes(w.id) ? " pop":"";
    return `<button class="tag${r?" res":""}${mine?" mine":""}${pop}" data-id="${esc(w.id)}" style="${pos}" aria-label="${L("Wish","Wunsch")} ${esc(w.code)}: ${esc(giftOf(w))}">
      <span class="card"><span class="no">${L("No.","Nr.")} ${esc(w.code)}</span><span class="w">${esc(giftOf(w))}</span><span class="a">${[genderWord(w), w.age?esc(w.age)+L(" years"," Jahre"):""].filter(Boolean).join(" · ")}</span>${r?`<span class="stamp">${mine?L("YOURS","DEINER"):L("GRANTED","VERGEBEN")}</span>`:""}</span>
    </button>`;
  }).join("");
  S._popped=null;
  $("#tags").querySelectorAll(".tag").forEach(b=>b.onclick=()=> b.dataset.sym ? openSym(b.dataset.sym) : openWish(b.dataset.id));
}
function renderList(ws, c){
  const l=$("#list");
  const sy = treeSyms(c).map(g=>{ const n=symCount(c,g.id);
    return `<button class="li sym" data-sym="${esc(g.id)}"><span class="no">♥ ${g.id==="general"?L("MONEY DONATION · ANY AMOUNT","GELDSPENDE · BELIEBIGER BETRAG"):L("SYMBOLIC GIFT · FOR EVERYONE","SYMBOLISCHES GESCHENK · FÜR ALLE")}</span><span class="w">${esc(g.title)}</span><span class="a">${g.amount?euro(g.amount)+" ":""}${L("donation","Spende")}${n?` · ${L(`given ${n}×`,`${n}× geschenkt`)}`:""}</span></button>`; }).join("");
  l.innerHTML = sy + ws.map(w=>{ const r=S.reservations[w.id]; const mine=r&&S.me&&r.by===S.me;
    return `<button class="li${r?" res":""}" data-id="${esc(w.id)}">${r?`<span class="badge">${mine?L("Your reserved wish","Dein reservierter Wunsch"):L("Granted","Vergeben")}</span>`:""}<span class="no">${L("WISH NO.","WUNSCH NR.")} ${esc(w.code)}</span><span class="w">${esc(giftOf(w))}</span><span class="a">${(w.age||w.gender)?(genderWord(w)?genderWord(w).charAt(0).toUpperCase()+genderWord(w).slice(1):L("Child","Kind"))+(w.age?", "+esc(w.age)+L(" years"," Jahre"):""):""}</span></button>`;}).join("");
  l.querySelectorAll(".li").forEach(b=>b.onclick=()=> b.dataset.sym ? openSym(b.dataset.sym) : openWish(b.dataset.id));
}

/* ---------- modal ---------- */
function privacyHTML(){
  const c=curCampaign()||{}; const org=c.org||"Friedensdorf International";
  return `<div class="privtxt">${L(`
<h3>Privacy – in short</h3>
<h4>Who is responsible</h4><p>Anika Lerch, private individual, Amsterdam. Contact: <a href="mailto:anikalerch@greenfriend.org">anikalerch@greenfriend.org</a>. This is a private, non-commercial initiative.</p>
<h4>What is stored</h4><ul><li>When you reserve a wish: your name, email address, the wish number and how your gift will get there.</li><li>When you click “I've donated”: only that a donation was made – no amount, no bank details.</li></ul>
<h4>What for</h4><p>Only to match your gift to the child, to send you one reminder before the deadline and to say thank you. Your details are not passed on, not used for advertising and only seen by Anika.</p>
<h4>Bank details</h4><p>The IBAN shown belongs to ${esc(org)}. If you donate, you transfer directly to them – this page never sees your bank details.</p>
<h4>How long</h4><p>All personal details are deleted at the latest by 31 January 2027.</p>
<h4>On your device</h4><p>Your browser remembers your reservation (a personal link) so you can see or release it later. No tracking, no advertising cookies.</p>
<h4>Your rights</h4><p>You can ask at any time what is stored about you, have it corrected or deleted, or withdraw your consent – a short email to <a href="mailto:anikalerch@greenfriend.org">anikalerch@greenfriend.org</a> is enough.</p>`,`
<h3>Datenschutz – kurz erklärt</h3>
<h4>Verantwortlich</h4><p>Anika Lerch, Privatperson, Amsterdam. Kontakt: <a href="mailto:anikalerch@greenfriend.org">anikalerch@greenfriend.org</a>. Es handelt sich um eine private, nicht kommerzielle Initiative.</p>
<h4>Was gespeichert wird</h4><ul><li>Wenn du einen Wunsch reservierst: dein Name, deine E-Mail-Adresse, die Wunschnummer und wie dein Geschenk ankommt.</li><li>Wenn du auf „Ich habe gespendet“ klickst: nur, dass gespendet wurde – kein Betrag, keine Bankdaten.</li></ul>
<h4>Wofür</h4><p>Nur, um dein Geschenk dem Kind zuzuordnen, dir eine Erinnerung vor dem Stichtag zu schicken und dir zu danken. Deine Angaben werden nicht weitergegeben, nicht für Werbung genutzt und nur von Anika gesehen.</p>
<h4>Bankverbindung</h4><p>Die angezeigte IBAN gehört ${esc(org)}. Wenn du spendest, überweist du direkt dorthin – diese Seite sieht deine Bankdaten nie.</p>
<h4>Wie lange</h4><p>Alle persönlichen Angaben werden spätestens am 31. Januar 2027 gelöscht.</p>
<h4>Auf deinem Gerät</h4><p>Dein Browser merkt sich deine Reservierung (ein persönlicher Link), damit du sie später ansehen oder aufheben kannst. Kein Tracking, keine Werbe-Cookies.</p>
<h4>Deine Rechte</h4><p>Du kannst jederzeit fragen, was über dich gespeichert ist, es berichtigen oder löschen lassen oder deine Einwilligung widerrufen – eine kurze E-Mail an <a href="mailto:anikalerch@greenfriend.org">anikalerch@greenfriend.org</a> genügt.</p>`)}</div>`;
}
function openPrivacy(){ $("#privModal").innerHTML=`<button class="close" aria-label="Close" id="pclose">×</button>`+privacyHTML(); $("#privScrim").classList.add("on"); $("#pclose").onclick=closePrivacy; }
function closePrivacy(){ $("#privScrim").classList.remove("on"); }
document.addEventListener("click", e=>{ const t=e.target.closest(".tip"); if(t) t.classList.toggle("open"); });
document.addEventListener("click", e=>{ const a=e.target.closest("[data-priv]"); if(a){ e.preventDefault(); e.stopPropagation(); openPrivacy(); } else if(e.target.id==="privScrim") closePrivacy(); }, true);
function openModal(html){ $("#modal").innerHTML = `<button class="close" aria-label="Close" id="mclose">×</button>`+html; $("#scrim").classList.add("on"); $("#mclose").onclick=closeModal; }
function closeModal(){ $("#scrim").classList.remove("on"); }

function contactFieldsHTML(required){
  const mc = S.myContact || {};
  const nm = mc.name || store.get("wb-name") || "", em = mc.email || store.get("wb-email") || "";
  return `<div class="contactbox">
    <div class="cb-t">${required?L("Your details","Deine Angaben"):L("Would you like to leave your details? <span>(optional)</span>","Magst du deine Angaben hinterlassen? <span>(optional)</span>")}</div>
    <input id="cName" maxlength="80" placeholder="${L("Your first and last name","Dein Vor- und Nachname")}${required?" *":""}" value="" autocomplete="off">
    <input id="cMail" maxlength="120" type="email" placeholder="${L("Your email address","Deine E-Mail-Adresse")}${required?" *":""}" value="" autocomplete="off">
    <input id="cWeb" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0" value="">
    <label class="consent"><input type="checkbox" id="cOk"> <span>${required?L("The organiser may store my name and email for this Wishing Tree, contact me about my gift and thank me. Only the organisers can see them.","Ich bin einverstanden, dass meine Angaben für diesen Wunschbaum gespeichert werden und ich zu meinem Geschenk kontaktiert werden darf."):L("The organisers may thank me and let me know how the Wishing Tree went. Only they can see my name and email.","Ich bin einverstanden, dass meine Angaben gespeichert werden und man sich bei mir bedankt und vom Wunschbaum erzählt.")} <a href="#" class="privlink" data-priv>${L("Privacy","Datenschutz")}</a></span></label>
  </div>`;
}
function readContact(required){
  const name=($("#cName")?.value||"").trim(), email=($("#cMail")?.value||"").trim(), ok=!!$("#cOk")?.checked;
  if(required && (!name || !email)) return {error:L("Please enter your name and email – we need them to match your gift.","Bitte gib Namen und E-Mail-Adresse an – wir brauchen sie, um dein Geschenk zuzuordnen.")};
  if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return {error:L("Please check your email address.","Bitte prüf deine E-Mail-Adresse.")};
  if(required && !ok) return {error:L("Please tick the box so we may store your name and email for this gift.","Bitte setz den Haken, damit wir Name und E-Mail für dieses Geschenk speichern dürfen.")};
  if((name||email) && !ok) return {error:L("Please tick the box so we may store your name and email – or leave both fields empty.","Bitte setz den Haken – oder lass beide Felder leer.")};
  return {name:name.slice(0,80), email:email.slice(0,120), ok};
}
function organiserName(c){ return c.company || L("the organiser","das Orga-Team"); }
function deliveryOptions(c){
  const o=[];
  if(c.dropoff || !c.shipTo) o.push({id:"organiser", title:L(`Bring it to ${organiserName(c)}`,`Zu ${organiserName(c)} bringen`), where:c.dropoff||L("Details follow from the organiser","Details folgen vom Orga-Team")});
  if(c.shipTo) o.push({id:"direct", title:L(`Send it directly to ${c.org}`,`Direkt an ${c.org} schicken`), where:c.shipTo});
  return o;
}
function deliveryOf(c,id){ const o=deliveryOptions(c); return o.find(x=>x.id===id) || o[0]; }
function deliveryShort(c,id){ return id==="online" ? `🛒 Online → ${c.org}` : id==="direct" ? `📦 ${L("Direct to","Direkt an")} ${c.org}` : `📍 ${L("To","An")} ${organiserName(c)}`; }
function labelText(w,c){ return `${L("No.","Nr.")} ${w.code} · ${pkgName(c)}`; }
function deliveryPickerHTML(c, sel){
  const o=deliveryOptions(c);
  if(o.length<2) return `<div class="deliv"><div class="cb-t">${L("How your gift gets there","So kommt dein Geschenk an")}</div><div class="dopt on"><b>${esc(o[0].title)}</b><span>${esc(o[0].where)}</span></div></div>`;
  return `<div class="deliv"><div class="cb-t">${L("How will your gift get there?","Wie kommt dein Geschenk an?")} *</div>
    ${o.map(x=>`<label class="dopt ${sel===x.id?"on":""}"><input type="radio" name="deliv" value="${x.id}" ${sel===x.id?"checked":""}><b>${esc(x.title)}</b><span>${esc(x.where)}</span></label>`).join("")}</div>`;
}
function bindDeliveryPicker(){ document.querySelectorAll('input[name=deliv]').forEach(r=>r.onchange=()=>document.querySelectorAll(".dopt").forEach(l=>l.classList.toggle("on", l.contains(r) ? r.checked : false))); }
function readDelivery(c){ const o=deliveryOptions(c); if(o.length<2) return o[0].id; const r=document.querySelector('input[name=deliv]:checked'); return r?r.value:null; }
async function saveContact(ct){ /* nothing is kept in the browser except the personal link */ }

function openSym(gid){
  const c=curCampaign(); const g=treeSyms(c).find(x=>x.id===gid); if(!g) return;
  const gen = g.id==="general";
  const n=symCount(c,g.id);
  const canW = S.demo || S.canWrite!==false;
  const ref = gen ? refOf(c) : `${refOf(c)} – ${g.title}`;
  const how = c.bank ? `<div class="how"><div class="how-t">${L("How to give","So kannst du spenden")}</div>${bankBoxHTML(c, ref).replace(/class="bank"/g,'class="bank light"')}</div>`
    : c.donateUrl ? `<p class="note">${L(`You'll find ${esc(c.org)}'s donation page at the very bottom of this page. Please donate${gen?"":" "+euro(g.amount)} and mention "${esc(ref)}".`,`Die Spendenseite von ${esc(c.org)} findest du ganz unten auf dieser Seite. Bitte spende${gen?"":" "+euro(g.amount)} und gib „${esc(ref)}“ an.`)}</p>`
    : `<p class="note">${L("Please ask the organisers how to give this gift.","Bitte frag das Orga-Team, wie du dieses Geschenk geben kannst.")}</p>`;
  openModal(`<div class="bigtag symtag">
    <div class="no">${gen?L("♥ MONEY DONATION","♥ GELDSPENDE"):L("♥ SYMBOLIC GIFT","♥ SYMBOLISCHES GESCHENK")}</div>
    <div class="w">${gen?L("Rather give money?","Lieber Geld spenden?"):esc(g.title)}</div>
    ${gen?"":`<div class="symamt">${euro(g.amount)}</div>`}
    ${g.desc?`<p class="symdesc">${esc(g.desc)}</p>`:""}
    <p class="note">${gen?L(`No time for gift shopping? A donation of any size goes straight to ${esc(c.org)}`,`Keine Zeit zum Geschenke kaufen? Jede Spende geht direkt an ${esc(c.org)}`):L(`This gift isn't for one particular child – it helps wherever ${esc(c.org)} needs it most. It can be given as often as you like`,`Dieses Geschenk ist nicht für ein bestimmtes Kind – es hilft dort, wo ${esc(c.org)} es am meisten braucht. Man kann es beliebig oft geben`)}${n?` – ${n} ${gen?L("donations","Spenden"):L("times","Mal")} ${L("so far","bisher")}`:""}.</p>
    ${how}
    ${canW?`<button class="btn red full" id="symDone">✓ ${gen?L("I've donated","Ich habe gespendet"):L("I've given this gift","Ich habe dieses Geschenk gegeben")}</button>`:""}
  </div>`);
  bindCopies($("#modal"));
  const b=$("#symDone"); if(b) b.onclick=()=>openPledge(c, gen?null:g);
}

function openWish(id){
  const w=S.wishes.find(x=>x.id===id); if(!w) return; const c=curCampaign();
  const r=S.reservations[id]; const mine = r && ((S.me && r.by===S.me) || (S.claimed||{})[id]);
  const meta = metaHTML(w,c);
  if(mine){ const t=S.tokens[w.code]||{}; openModal(successHTML(w,c,true,t.delivery||r.delivery)); bindSuccess(w,c); return; }
  if(r){
    openModal(`<div class="bigtag"><div class="no">${L("WISH NO.","WUNSCH NR.")} ${esc(w.code)}</div><div class="lead">${L("This wish","Dieser Wunsch")}</div><div class="w">${esc(giftOf(w))}</div>${meta}<p class="note" style="font-size:15px">${L("✨ is already being granted – someone else has reserved it. More wishes are waiting for you on the tree.","✨ wird schon erfüllt – jemand anderes hat ihn reserviert. Am Baum warten noch mehr Wünsche auf dich.")}</p><div class="claimbox"><b>${L("Is this your wish?","Ist das dein Wunsch?")}</b><p>${L("Enter the email address you reserved with to see your details or release the reservation.","Gib die E-Mail-Adresse ein, mit der du reserviert hast – dann siehst du deine Details oder kannst die Reservierung aufheben.")}</p><div class="claimrow"><input id="clMail" type="email" autocomplete="email" placeholder="${L("Your email address","Deine E-Mail-Adresse")}"><button class="btn red" id="clBtn">${L("Open","Öffnen")}</button></div><p class="err" id="clErr"></p></div><button class="btn dark full" id="other">${L("Choose another wish","Anderen Wunsch aussuchen")}</button></div>`);
    $("#other").onclick=closeModal;
    const go=async()=>{ const e=($("#clMail").value||"").trim(); if(!e){ $("#clErr").textContent=L("Please enter your email address.","Bitte gib deine E-Mail-Adresse ein."); return; }
      const btn=$("#clBtn"); btn.disabled=true;
      try{
        const d=await api("manage",{action:"claim", code:w.code, email:e});
        S.tokens[w.code]={token:d.token, delivery:d.reservation.delivery, canRelease:d.reservation.can_release}; saveTokens();
        S.reservations[w.id]={wishId:w.id, by:S.me, delivery:d.reservation.delivery};
        openModal(successHTML(w,c,true,d.reservation.delivery)); bindSuccess(w,c); refresh();
      }catch(err){
        btn.disabled=false;
        $("#clErr").textContent = err.code==="too_many_attempts" ? L("Too many attempts – please write to anikalerch@greenfriend.org.","Zu viele Versuche – bitte schreib an anikalerch@greenfriend.org.") : L("This email doesn't match the reservation.","Diese E-Mail-Adresse passt nicht zu der Reservierung.");
      } };
    $("#clBtn").onclick=go; $("#clMail").onkeydown=e=>{ if(e.key==="Enter") go(); };
    return;
  }
  if(isClosed(c)){
    openModal(`<div class="bigtag"><div class="no">${L("WISH NO.","WUNSCH NR.")} ${esc(w.code)}</div><div class="w">${esc(giftOf(w))}</div>${meta}<p class="note" style="font-size:15px">${L("The initiative has ended – thank you!","Die Aktion ist abgeschlossen – danke!")}</p><button class="btn dark full" id="other">${L("Back to the tree","Zurück zum Baum")}</button></div>`);
    $("#other").onclick=closeModal; return;
  }
  S.formOpenedAt = Date.now();
  const readOnly = false;
  openModal(`<div class="bigtag">
    <div class="no">${L("WISH NO.","WUNSCH NR.")} ${esc(w.code)}</div>
    ${giftTitle(w)}
    ${meta}
    <p class="privnote">${L("To protect the children: no names, just a number.","Zum Schutz der Kinder ohne Namen – nur mit Nummer.")}</p>
    ${readOnly ? `<p class="note">${L(`You can view this tree but not reserve wishes. Ask the person who shared it to give you "Contributor" access.`,`Du kannst den Baum ansehen, aber keine Wünsche reservieren. Bitte die Person, die ihn geteilt hat, dir Zugriff als „Mitwirkende:r“ zu geben.`)}</p>` : `
    <div class="formbox">
    ${contactFieldsHTML(true)}
    ${deliveryPickerHTML(c, deliveryOptions(c).length<2 ? deliveryOptions(c)[0].id : null)}
    <p class="note mailnote">${L(`After reserving you'll see all the details right away and can download them as a PDF, including a label (for the gift bag, or for the parcel if you post it).`,`Nach dem Reservieren siehst du sofort alle Details und kannst sie als PDF herunterladen – inklusive Aufkleber (für die Geschenktüte bzw. beim Versand per Post für das Paket).`)}</p>
    </div>
    <button class="btn red full" id="resBtn">🎁 ${L("Grant this wish","Diesen Wunsch erfüllen")}</button>
    <p class="note">${L(`By reserving you commit to getting the gift there by ${esc(fmtDate(c.deadline))}. You can release your reservation until ${esc(fmtDate(relUntil(c)))}.`,`Mit dem Reservieren sagst du zu, dass das Geschenk bis ${esc(fmtDate(c.deadline))} ankommt. Bis zum ${esc(fmtDate(relUntil(c)))} kannst du die Reservierung wieder aufheben.`)}</p>
    <div class="err" id="resErr"></div>`}
  </div>`);
  bindDeliveryPicker();
  const b=$("#resBtn"); if(b) b.onclick=()=>reserve(w);
}
async function reserve(w){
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
function loadJsPDF(){ return import("jspdf"); }
async function makeLabelPdf(w,c,d){
  const {jsPDF}=await loadJsPDF();
  const doc=new jsPDF({unit:"mm",format:"a4"});
  const clean=t=>String(t||"").replace(/[^\x20-\x7E -ÿ–—€„“”‚‘’\n]/g,"");
  const label=(y,post)=>{
    doc.setLineDashPattern([2,2],0); doc.setDrawColor(198,61,58); doc.setLineWidth(0.6); doc.roundedRect(20,y,170,post?92:36,4,4);
    doc.setLineDashPattern([],0);
    // top-left: reference + number (for Friedensdorf)
    doc.setTextColor(120,110,95); doc.setFont("helvetica","bold"); doc.setFontSize(11);
    doc.text(clean(L("Reference: ","Betreff: ")+pkgName(c)), 28, y+12);
    doc.setTextColor(198,61,58); doc.setFontSize(26); doc.text(L("No. ","Nr. ")+clean(w.code), 28, y+25);
    if(!post){ doc.setTextColor(140,130,115); doc.setFont("helvetica","normal"); doc.setFontSize(9);
      doc.text(clean(L("Hand-over to","Übergabe an")), 120, y+12);
      doc.setTextColor(29,26,22); doc.setFont("helvetica","bold"); doc.setFontSize(14); doc.text(clean(organiserName(c)), 120, y+20);
      doc.setFont("helvetica","normal"); doc.setFontSize(10); doc.setTextColor(120,110,95); doc.text(clean(L("for ","für ")+c.org), 120, y+26);
      return; }
    // divider
    doc.setDrawColor(200,192,178); doc.setLineWidth(0.3); doc.line(28, y+34, 182, y+34);
    // bottom-right: recipient address (for the carrier)
    doc.setTextColor(140,130,115); doc.setFont("helvetica","normal"); doc.setFontSize(9);
    doc.text(clean(L("Recipient","Empfänger")), 92, y+46);
    doc.setTextColor(29,26,22); doc.setFont("helvetica","bold"); doc.setFontSize(18);
    doc.text(doc.splitTextToSize(clean(c.shipTo||d.where),90), 92, y+56);
  };
  const r=S.reservations[w.id]||{}; const who=clean((S.myContact&&S.myContact.name)||r.name||"");
  const kid=[genderWord(w)?genderWord(w).charAt(0).toUpperCase()+genderWord(w).slice(1):"", w.age?`${w.age} ${L("years","Jahre")}`:""].filter(Boolean).join(", ");
  { // little tree, same as the page logo, top right
    const X=170,Y=9,k=0.66, poly=(pts,col)=>{ doc.setFillColor(...col); const segs=[]; for(let i=1;i<pts.length;i++) segs.push([(pts[i][0]-pts[i-1][0])*k,(pts[i][1]-pts[i-1][1])*k]); doc.lines(segs,X+pts[0][0]*k,Y+pts[0][1]*k,[1,1],"F",true); };
    poly([[16,12],[7,28],[25,28]],[43,115,82]);
    doc.setFillColor(139,90,43); doc.rect(X+14*k,Y+27*k,4*k,4*k,"F");
    poly([[16,2],[18.2,6.6],[23.2,7.3],[19.6,10.8],[20.5,15.8],[16,13.4],[11.5,15.8],[12.4,10.8],[8.8,7.3],[13.8,6.6]],[230,180,80]);
  }
  let y=20;
  doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.setTextColor(198,61,58);
  doc.text(L("YOUR RESERVATION","DEINE RESERVIERUNG"), 20, y);
  doc.setFontSize(24); doc.text(L("Wish No. ","Wunsch Nr. ")+clean(w.code), 20, y+11);
  doc.setTextColor(29,26,22); doc.setFontSize(16); doc.text(doc.splitTextToSize(clean(giftOf(w)),170), 20, y+20);
  doc.setFont("helvetica","normal"); doc.setFontSize(11); doc.setTextColor(90,84,72);
  doc.text(clean([kid, L("Budget ","Budget ")+(c.budget||"€20–30"), who?L("Reserved by ","Reserviert von ")+who:""].filter(Boolean).join("  ·  ")), 20, y+28);
  doc.setDrawColor(220,212,198); doc.setLineWidth(0.3); doc.line(20, y+33, 190, y+33);
  const row=(lab,val,yy)=>{ doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.setTextColor(140,130,115); doc.text(clean(lab),20,yy);
    doc.setFont("helvetica","normal"); doc.setFontSize(11); doc.setTextColor(29,26,22); const t=doc.splitTextToSize(clean(val),125); doc.text(t,62,yy); return yy+Math.max(7,t.length*5+2); };
  let yy=y+41;
  const how = d.id==="direct" ? L(`Send it by post directly to Friedensdorf (collection point):\n`,`Per Post direkt an das Friedensdorf (Sammelstelle):\n`)+(c.shipTo||d.where)
                              : L(`Hand it over in person to ${organiserName(c)}:\n`,`Persönlich bei ${organiserName(c)} abgeben:\n`)+(c.dropoff||d.where);
  yy=row(L("Delivery","Abgabe"), how, yy);
  yy=row(L("Deadline","Frist"), L(`Arrive by ${fmtDate(c.deadline)}`,`Bis ${fmtDate(c.deadline)}`), yy);
  yy=row(L("Change of plans?","Doch keine Zeit?"), L(`Release your reservation on the website until ${fmtDate(relUntil(c))} – or write to anikalerch@greenfriend.org.`,`Reservierung auf der Website bis ${fmtDate(relUntil(c))} aufheben – oder an anikalerch@greenfriend.org schreiben.`), yy);
  const ship = d.id==="direct";
  yy=row(ship?L("Packing","Verpacken"):L("Gift bag","Geschenktüte"), ship ? L(`Put the gift in a gift bag (don't seal it – Friedensdorf checks every gift), pack it in a parcel and stick the label below on the outside of the parcel.`,`Geschenk in eine Geschenktüte einpacken (nicht zukleben – das Friedensdorf prüft jedes Geschenk), in ein Paket legen und den Aufkleber unten außen auf das Paket kleben.`)
                                             : L(`Put the gift in a gift bag (don't seal it – Friedensdorf checks every gift) and stick the label below on the bag.`,`Geschenk in eine Geschenktüte einpacken (nicht zukleben – das Friedensdorf prüft jedes Geschenk) und den Aufkleber unten auf die Tüte kleben.`), yy);
  { const ly=Math.max(yy+10,140);
  doc.setFont("helvetica","normal"); doc.setFontSize(9); doc.setTextColor(140,130,115);
  doc.text(ship?L("Cut out the label and stick it on the outside of the parcel","Aufkleber ausschneiden und außen auf das Paket kleben"):L("Cut out the label and stick it on the gift bag","Aufkleber ausschneiden und auf die Geschenktüte kleben"), 20, ly-3);
  label(ly,ship);
  }
  doc.setFontSize(9); doc.setTextColor(140,130,115);
  doc.text(clean(L(`Organised by ${organiserName(c)} for ${c.org}`,`Organisiert von ${organiserName(c)} für ${c.org}`)), 20, 285);
  return doc.output("arraybuffer");
}
async function emailHash(e){ const t=String(e||"").trim().toLowerCase(); const buf=await crypto.subtle.digest("SHA-256", new TextEncoder().encode("wb26|"+t)); return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join(""); }
function giftTitle(w){
  if(!w.link) return `<div class="w">${esc(giftOf(w))}</div>`;
  return `<a class="w wlink" href="${esc(w.link)}" target="_blank" rel="noopener noreferrer" title="${L("Gift idea – opens in a new tab","Geschenkidee – öffnet in neuem Tab")}">${esc(giftOf(w))}<span class="ext">↗</span></a><p class="ideahint">${L("💡 Just an idea – it doesn't have to be this exact product. Something similar is just as lovely.","💡 Nur eine Idee – es muss nicht genau dieses Produkt sein. Etwas Ähnliches ist genauso schön.")}</p>`;
}
function metaHTML(w,c){ return `<div class="meta">${(w.age||w.gender)?`<span>${genderIcon(w)} ${genderWord(w)?genderWord(w).charAt(0).toUpperCase()+genderWord(w).slice(1):L("Child","Kind")}${w.age?`, ${esc(w.age)} ${L("years","Jahre")}`:""}</span>`:""}<span>💶 ${esc(c.budget||"€20–30")}</span></div>`; }
function ownCanRelease(w,c){ const t=S.tokens[w.code]; return canRelease(c) && (!t || t.canRelease!==false); }
function successHTML(w,c,again,deliv){
  const d = deliveryOf(c, deliv);
  const r = S.reservations[w.id] || {};
  const others = deliveryOptions(c).filter(o=>o.id!==d.id);
  const due = esc(fmtDate(c.deadline));
  const box = L(`Put the gift bag in a shipping box and write <b>No. ${esc(w.code)}</b> on the box as well.`,`Leg die Geschenktüte in einen Versandkarton und schreib <b>Nr. ${esc(w.code)}</b> auch auf den Karton.`);
  const toWhom = d.id==="direct" ? box+" "+L(`Post it to ${esc(c.org)} so it arrives by <b>${due}</b>:`,`Schick ihn so an ${esc(c.org)}, dass er bis <b>${due}</b> ankommt:`)
                                 : L(`Bring the gift bag to ${esc(organiserName(c))} by <b>${due}</b>:`,`Bring die Geschenktüte bis <b>${due}</b> zu ${esc(organiserName(c))}:`);
  const done = !!r.sent;
  return `<div class="bigtag success">
    <div class="no">${L("WISH NO.","WUNSCH NR.")} ${esc(w.code)}</div>
    ${giftTitle(w)}
    ${metaHTML(w,c)}
    <p class="thx">${again?L("✓ You're granting this wish","✓ Du erfüllst diesen Wunsch"):L("🎉 Reserved – thank you, you're putting a smile on a child's face!","🎉 Reserviert – danke, du zauberst einem Kind ein Lächeln ins Gesicht!")}</p>
    <p class="dlhint">${L("Important: download your reservation so you have all the details ready for the next steps.","Wichtig: Lade deine Reservierung herunter, damit du alle Details für die nächsten Schritte zur Hand hast.")}</p>
    <button class="btn red full" id="pdfBtn" style="margin:4px 0 14px">📄 ${L("Download confirmation &amp; label","Bestätigung &amp; Aufkleber herunterladen")}</button>
    <ol class="flow onebox">
      <li><i>1</i><div><b>${L("Buy the gift","Geschenk kaufen")}</b><p>${L(`For max. ${esc(c.budget||"€20–30")}`,`Für max. ${esc(c.budget||"€20–30")}`)}.</p></div></li>
      <li><i>2</i><div><b>${L("Put it in a gift bag &amp; label it with:","In eine Geschenktüte einpacken &amp; beschriften mit:")}</b>
        <div class="labelbox"><div class="lb-main">${L("No.","Nr.")} ${esc(w.code)}</div><div class="lb-sub">${esc(pkgName(c))}</div></div>
</div></li>
      <li><i>3</i><div><b>${d.id==="direct"?L("Send it","Verschicken"):L("Bring it","Vorbeibringen")}</b><p>${toWhom}</p><div class="addr">${esc(d.where)}</div>
        ${others.length?`<p class="small">${others.map(o=>`${L("Would you rather","Doch lieber")} <a href="#" class="dlink" data-setdeliv="${o.id}">${esc(L(o.title.charAt(0).toLowerCase()+o.title.slice(1),o.title.charAt(0).toLowerCase()+o.title.slice(1)))}</a>?`).join(" · ")}</p>`:""}</div></li>
    </ol>
    ${d.id==="direct"?`<p class="note mailnote">${L(`Download your confirmation incl. label. You can reopen the details any time by tapping your yellow tag <b>No. ${esc(w.code)}</b> – on the same device you used to reserve.`,`Lade deine Bestätigung inkl. Aufkleber herunter. Die Details öffnest du jederzeit wieder über deinen gelben Anhänger <b>Nr. ${esc(w.code)}</b> – auf demselben Gerät wie beim Reservieren.`)}</p>`:""}
    <button class="btn dark full" id="okBtn">${L("Back to the tree","Zurück zum Baum")}</button>
    ${ownCanRelease(w,c)?`<button class="btn ghost full" id="relBtn2" style="color:#6c6457">${L("Release reservation","Reservierung aufheben")}</button>`:""}

  </div>`;
}
function bindSuccess(w,c){
  c = c || curCampaign();
  bindCopies($("#modal"));
  $("#okBtn").onclick=closeModal;
  const pb=$("#pdfBtn"); if(pb) pb.onclick=async()=>{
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
  const askRel=()=>{
    const old=$("#relAsk"); if(old){ old.scrollIntoView({behavior:"smooth",block:"center"}); return; }
    const box=document.createElement("div"); box.className="relask"; box.id="relAsk";
    box.innerHTML=`<p><b>${L("Are you sure?","Bist du sicher?")}</b> ${L(`Wish No. ${esc(w.code)} goes back on the tree and someone else can take it.`,`Wunsch Nr. ${esc(w.code)} hängt dann wieder am Baum und jemand anderes kann ihn übernehmen.`)}</p>
      <div class="row"><button class="btn red" id="relYes">${L("Yes, release it","Ja, aufheben")}</button><button class="btn ghost" id="relNo">${L("No, keep it","Nein, behalten")}</button></div>`;
    const anchor=$("#relBtn2")||$("#okBtn"); anchor.insertAdjacentElement("afterend",box);
    box.scrollIntoView({behavior:"smooth",block:"center"});
    $("#relNo").onclick=()=>box.remove();
    $("#relYes").onclick=()=>{ $("#relYes").disabled=true; relFn(); };
  };
  ["#relBtn","#relBtn2"].forEach(id=>{ const x=$(id); if(x) x.onclick=askRel; });
}

function confetti(){
  const cols=["#e6b450","#c63d3a","#f8f1e4","#2b7352","#ffd98a"];
  for(let i=0;i<70;i++){
    const d=document.createElement("div"); d.className="confetti";
    d.style.background=cols[i%cols.length]; d.style.left=(50+(Math.random()-.5)*20)+"vw"; d.style.top="45vh";
    document.body.appendChild(d);
    const dx=(Math.random()-.5)*900, dy=-Math.random()*500-100, rot=Math.random()*720;
    d.animate([{transform:"translate(0,0) rotate(0)",opacity:1},{transform:`translate(${dx*.6}px,${dy}px) rotate(${rot/2}deg)`,opacity:1,offset:.4},{transform:`translate(${dx}px,${400+Math.random()*300}px) rotate(${rot}deg)`,opacity:0}],{duration:1800+Math.random()*900,easing:"cubic-bezier(.2,.7,.4,1)"}).onfinish=()=>d.remove();
  }
}

/* ---------- snow ---------- */
(function snow(){
  const cv=$("#snow"), cx=cv.getContext("2d"); let W_,H_,flakes=[];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function size(){ W_=cv.width=innerWidth*devicePixelRatio; H_=cv.height=innerHeight*devicePixelRatio; cv.style.width=innerWidth+"px"; cv.style.height=innerHeight+"px";
    const n=Math.min(140, Math.round(innerWidth/9)); flakes=Array.from({length:n},()=>({x:Math.random()*W_,y:Math.random()*H_,r:(Math.random()*2+.6)*devicePixelRatio,s:Math.random()*.6+.25,d:Math.random()*Math.PI*2})); }
  size(); addEventListener("resize",size);
  function tick(){ cx.clearRect(0,0,W_,H_); cx.fillStyle="rgba(255,255,255,.75)";
    for(const f of flakes){ f.y+=f.s*devicePixelRatio; f.d+=.01; f.x+=Math.sin(f.d)*.4*devicePixelRatio; if(f.y>H_){f.y=-5;f.x=Math.random()*W_;} cx.beginPath(); cx.arc(f.x,f.y,f.r,0,7); cx.fill(); }
    if(!reduce) requestAnimationFrame(tick); }
  tick();
})();

/* ---------- music: "Silent Night" (1818) → walk-up → "Jingle Bells" (1857) → "Deck the Halls" – all public domain; real grand piano samples ---------- */
(function music(){
  const btn=$("#musicBtn"); let ctx=null, timer=null, on=false, master=null, rev=null, dry=null, bus=null;
  const SEMI={C:0,"C#":1,D:2,"D#":3,E:4,F:5,"F#":6,G:7,"G#":8,A:9,"A#":10,B:11};
  const fq=n=>{ const m=n.match(/^([A-G]#?)(\d)$/); return 440*Math.pow(2,(SEMI[m[1]]+12*(+m[2]+1)-69)/12); };
  const CH={C:["E3","G3","C4"],F:["F3","A3","C4"],G:["G3","B3","D4"],G7:["G3","B3","F4"],D:["F#3","A3","D4"],D7:["F#3","C4","D4"],Em:["E3","G3","B3"],Am:["E3","A3","C4"],A7:["E3","G3","C#4"],C6:["E3","G3","A3"]};
  const BASS={C:"C2",F:"F2",G:"G2",G7:"G2",D:"D2",D7:"D2",Em:"E2",Am:"A2",A7:"A2",C6:"C2"};
  const up=a=>a.map(([n,b])=>[n.replace(/\d/,d=>+d+1),b]);
  const bars=(list,len)=>list.map(c=>[c,len]);
  // Jingle Bells (James Lord Pierpont, 1857) in G
  const jbVerseA=[["D4",1],["B4",1],["A4",1],["G4",1],["D4",3],["D4",.5],["D4",.5],["D4",1],["B4",1],["A4",1],["G4",1],["E4",4],["E4",1],["C5",1],["B4",1],["A4",1],["F#4",4],["D5",1],["D5",1],["C5",1],["A4",1],["B4",4]];
  const jbVerseB=[["D4",1],["B4",1],["A4",1],["G4",1],["D4",3],["D4",.5],["D4",.5],["D4",1],["B4",1],["A4",1],["G4",1],["E4",3],["E4",1],["E4",1],["C5",1],["B4",1],["A4",1],["D5",1],["D5",1],["D5",1],["D5",1],["E5",1],["D5",1],["C5",1],["A4",1],["G4",2],["D5",2]];
  const jbChorusA=[["B4",1],["B4",1],["B4",2],["B4",1],["B4",1],["B4",2],["B4",1],["D5",1],["G4",1.5],["A4",.5],["B4",4],["C5",1],["C5",1],["C5",1.5],["C5",.5],["C5",1],["B4",1],["B4",1],["B4",.5],["B4",.5],["B4",1],["A4",1],["A4",1],["B4",1],["A4",2],["D5",2]];
  const jbChorusB=[["B4",1],["B4",1],["B4",2],["B4",1],["B4",1],["B4",2],["B4",1],["D5",1],["G4",1.5],["A4",.5],["B4",4],["C5",1],["C5",1],["C5",1.5],["C5",.5],["C5",1],["B4",1],["B4",1],["B4",.5],["B4",.5],["D5",1],["D5",1],["C5",1],["A4",1],["G4",4]];
  const JB={bpm:122, swing:.58, mel:[...jbVerseA,...jbVerseB,...jbChorusA,...jbChorusB,...jbChorusA,...jbChorusB],
    ch:[...bars(["G","G","G","C","Am","D","D7","G"],4),...bars(["G","G","G","C","Am","G","D7","G"],4),
        ...bars(["G","G","G","G","C","G","A7","D7"],4),...bars(["G","G","G","G","C","G","D7","G"],4),
        ...bars(["G","G","G","G","C","G","A7","D7"],4),...bars(["G","G","G","G","C","G","D7","G"],4)]};
  // Deck the Halls (Welsh traditional) in C, swung
  const deckA=[["G4",1.5],["F4",.5],["E4",1],["D4",1],["C4",1],["D4",1],["E4",1],["C4",1],["D4",.5],["E4",.5],["F4",.5],["D4",.5],["E4",1.5],["D4",.5],["C4",1],["B3",1],["C4",2]];
  const deckB=[["D4",1.5],["E4",.5],["F4",1],["D4",1],["E4",1.5],["F4",.5],["G4",1],["D4",1],["E4",.5],["F#4",.5],["G4",1],["A4",.5],["B4",.5],["C5",1],["B4",1],["A4",1],["G4",2]];
  const deckC=[["G4",1.5],["F4",.5],["E4",1],["D4",1],["C4",1],["D4",1],["E4",1],["C4",1],["A4",.5],["A4",.5],["A4",.5],["A4",.5],["G4",1.5],["F4",.5],["E4",1],["D4",1],["C4",2]];
  const deckChA=[["C",2],["C",2],["F",2],["C",2],["G7",2],["C",2],["G7",2],["C",2]];
  const deckChB=[["G",2],["G",2],["C",2],["G",2],["Em",2],["D",2],["D7",2],["G",2]];
  const deckChC=[["C",2],["C",2],["F",2],["C",2],["F",2],["C",2],["G7",2],["C",2]];
  const DECK={bpm:110, swing:.58, mel:up([...deckA,...deckA,...deckB,...deckC]), ch:[...deckChA,...deckChA,...deckChB,...deckChC]};
  // Silent Night (Franz Xaver Gruber, 1818) in C, 6/8 counted in eighths – soft ballad with arpeggios
  const snA=[["G4",1.5],["A4",.5],["G4",1],["E4",3]];
  const snMid=[["A4",2],["A4",1],["C5",1.5],["B4",.5],["A4",1],["G4",1.5],["A4",.5],["G4",1],["E4",3]];
  const SN={bpm:150, style:"arp", gap:0, mel:[...snA,...snA,["D5",2],["D5",1],["B4",3],["C5",2],["C5",1],["G4",3],...snMid,...snMid,
      ["D5",2],["D5",1],["F5",1.5],["D5",.5],["B4",1],["C5",3],["E5",3],["C5",1.5],["G4",.5],["E4",1],["G4",1.5],["F4",.5],["D4",1],["C4",6]],
    ch:[...bars(["C","C","G","C","F","C","F","C","G","C"],6),["C",3],["G7",3],["C",6]]};
  // walk-up transition into Jingle Bells (swing tempo)
  const TR={bpm:122, swing:.58, gap:0, mel:[["D5",1],["E4",.5],["F#4",.5],["G4",.5],["A4",.5],["B4",.5],["C5",.5],["D5",2],["C5",.5],["B4",.5],["A4",.5],["F#4",.5]],
    ch:[["G",2],["C",2],["D7",4]]};
  const SONGS=[JB,DECK,SN,TR]; // Jingle Bells first; the walk-up leads back into it on every loop
  function impulse(sec){ const n=ctx.sampleRate*sec, b=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let c=0;c<2;c++){ const d=b.getChannelData(c); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3); } return b; }
  function out(node, wet){ node.connect(dry); const s=ctx.createGain(); s.gain.value=wet; node.connect(s); s.connect(rev); }
  // real piano samples (FluidR3 GM grand piano, MIT licence), every 3 semitones, pitch-shifted in between
  const SAMP={}; const SNAMES=[]; for(let o=1;o<=6;o++) ["C","Eb","Gb","A"].forEach(n=>SNAMES.push(n+o));
  const smidi=n=>({C:0,Eb:3,Gb:6,A:9})[n.replace(/\d/,"")]+12*(+n.slice(-1)+1);
  let loading=null;
  function loadPiano(){ if(loading) return loading;
    loading=Promise.all(SNAMES.map(n=>fetch("piano/"+n+".mp3").then(r=>{ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(a=>new Promise((res,rej)=>ctx.decodeAudioData(a,res,rej))).then(buf=>{ SAMP[smidi(n)]=buf; })));
    return loading; }
  function piano(f,t,d,vol){
    const m=Math.round(69+12*Math.log2(f/440)); let best=null, bd=99;
    for(const k in SAMP){ const dd=Math.abs(m-k); if(dd<bd){bd=dd;best=+k;} }
    if(best==null) return;
    const src=ctx.createBufferSource(), g=ctx.createGain();
    src.buffer=SAMP[best]; src.playbackRate.value=Math.pow(2,(m-best)/12);
    const end=t+Math.max(.2,d)+.04;
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.018); g.gain.setTargetAtTime(vol*.72,t+.05,Math.max(.25,d*.8)); g.gain.setValueAtTime(vol*.72,end); g.gain.exponentialRampToValueAtTime(.0005,end+1.4);
    src.connect(g); out(g,.46); src.start(t); src.stop(end+1.45);
  }
  // flatten into events
  let EV=[], loopLen=0;
  function build(){ EV=[]; let t0=0;
    SONGS.forEach(s=>{ const B=60/s.bpm, sw=s.swing||.5;
      const at=p=>{ const w=Math.floor(p+1e-6), f=p-w; return (w+(Math.abs(f-.5)<1e-3?sw:f))*B; };
      let p=0;
      s.mel.forEach(([n,b])=>{ const st=at(p), en=at(p+b); const fr=p-Math.floor(p+1e-6), acc = fr>1e-3 ? .86 : (Math.round(p)%2===0 ? 1.06 : .96); EV.push({t:t0+st, k:"m", f:fq(n), d:(en-st)*1.1, acc}); p+=b; });
      let pc=0; s.ch.forEach(([c,b])=>{ EV.push({t:t0+at(pc),k:"c",c,d:b*B,B,beats:b,style:s.style||"stride"}); pc+=b; });
      t0+=Math.max(at(p),at(pc))+B*(s.gap!=null?s.gap:3); });
    loopLen=t0; EV.sort((a,b)=>a.t-b.t); }
  let start0=0, idx=0, loopN=0;
  function schedule(){
    const horizon=ctx.currentTime+.3;
    while(true){
      if(idx>=EV.length){ idx=0; loopN++; }
      const e=EV[idx], at=start0+loopN*loopLen+e.t;
      if(at>horizon) break;
      if(at>=ctx.currentTime-.05){
        const hum=()=>(Math.random()-.5)*.03, vel=v=>v*(.88+Math.random()*.16);
        if(e.k==="m"){ piano(e.f,at+.006+hum()*.6,e.d,vel(.27*(e.acc||1))); }
        else { const n=Math.max(1,Math.round(e.beats)), ch=CH[e.c].map(fq), bs=fq(BASS[e.c]);
          if(e.style==="arp"){ // ballad: low bass held, chord tones rolled gently on every eighth
            piano(bs,at,e.d*1.05,vel(.2)); const seq=[ch[0],ch[1],ch[2],ch[1],ch[2],ch[1]];
            for(let i=1;i<n;i++) piano(seq[i%seq.length],at+i*e.B+hum(),e.B*2.2,vel(.07));
          } else
          // stride left hand: bass (root / fifth) on 1 and 3, soft chord on 2 and 4
          // soft, rolled comping: warm bass held over two beats, chord rolled gently on 2 and 4
          for(let i=0;i<n;i++){ const tt=at+i*e.B;
            if(i%2===0){ const f=(i%4===2)?bs*1.5:bs; piano(f,tt+Math.abs(hum())*.5,e.B*1.9,vel(.17)); }
            else ch.forEach((f,j)=>piano(f,tt+.012*j+Math.abs(hum())*.5,e.B*1.1,vel(.05))); }
        }
      }
      idx++;
    }
  }
  function begin(){
    try{
      if(!ctx){ ctx=new (window.AudioContext||window.webkitAudioContext)();
        master=ctx.createGain(); master.gain.value=.6; const lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=2000; lp.Q.value=.3; master.connect(lp); lp.connect(ctx.destination);
        dry=ctx.createGain(); dry.gain.value=.85; dry.connect(master);
        rev=ctx.createConvolver(); rev.buffer=impulse(2.8); const rg=ctx.createGain(); rg.gain.value=.62; rev.connect(rg); rg.connect(master);
        build(); }
      ctx.resume(); on=true; paint(L("Loading …","Lädt …"));
      loadPiano().then(()=>{ if(!on) return; start0=ctx.currentTime+.15; idx=0; loopN=0; clearInterval(timer); timer=setInterval(schedule,80); paint(); })
        .catch(()=>{ on=false; loading=null; paint(); toast(L("The music couldn't be loaded","Die Musik konnte nicht geladen werden")); });
      return;
    }catch(e){ toast(L("Music isn't available in this browser","Musik ist in diesem Browser nicht verfügbar")); on=false; }
    paint();
  }
  function stop(){ clearInterval(timer); timer=null; on=false; try{ ctx && ctx.suspend(); }catch(e){} paint(); }
  function paint(msg){ btn.classList.toggle("on",on); btn.setAttribute("aria-pressed",on); $("#musicLbl").textContent = msg || (on ? L("Music on","Musik an") : L("Music","Musik")); }
  window._paintMusic=()=>paint();
  btn.onclick=()=> on ? stop() : begin();
})();

boot();
}
