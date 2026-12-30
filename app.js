// UI layer: loads companies.csv, renders results, filters, detail dialog.
// All matching and ranking lives in search.js.
import {prepare,searchCompanies,normalize} from "./search.js";

const $=id=>document.getElementById(id);
const els={q:$("q"),clear:$("clearBtn"),state:$("stateFilter"),tabs:$("statusTabs"),
  sort:$("sortSelect"),reset:$("resetBtn"),count:$("count"),skeleton:$("skeleton"),
  wrap:$("resultsWrap"),results:$("results"),empty:$("empty"),pager:$("pager"),
  detail:$("detail"),detailBody:$("detailBody")};
const PAGE=10;   // results per page
let companies=[],statuses=[],byName=new Map(),byOldName=new Map(),timer;
let status="",page=1;   // status filter lives in the tabs, not a <select>

// ---------- formatting ----------
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Indian units, as on MCA/FileSure pages: ₹1.42 Cr, ₹47.40 L
const inrShort=n=>{n=Number(n);
  if(n>=1e7)return "₹"+(n/1e7).toFixed(2)+" Cr";
  if(n>=1e5)return "₹"+(n/1e5).toFixed(2)+" L";
  return "₹"+n.toLocaleString("en-IN");};
const inrFull=n=>"₹"+Number(n).toLocaleString("en-IN");
const dateFmt=d=>new Date(d+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
const yearsSince=d=>{const a=new Date(d+"T00:00:00"),n=new Date();
  let y=n.getFullYear()-a.getFullYear(); if(n<new Date(n.getFullYear(),a.getMonth(),a.getDate()))y--; return y;};
const STATUS_CLASS={"Active":"st-active","Strike Off":"st-strike","Under Liquidation":"st-liq","Amalgamated":"st-amal"};
const stClass=s=>STATUS_CLASS[s]||"st-all";
const statusLabel=s=>`<span class="status ${stClass(s)}">${esc(s)}</span>`;
// CIN layout: L/U + 5-digit industry code + state code + year + type + serial
const CIN_TYPE={PTC:"Private limited company",PLC:"Public limited company",OPC:"One person company",GOI:"Government company",NPL:"Not-for-profit company"};
function decodeCin(cin){
  const m=/^([LU])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/.exec(cin);
  return m?{listed:m[1]==="L"?"Listed":"Unlisted",industry:m[2],type:CIN_TYPE[m[5]]||m[5]}:null;
}
const CHECK='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Mark query words inside a name. Splits the raw text, then escapes each piece.
function highlight(text,query){
  const words=normalize(query).split(" ").filter(w=>w.length>=3);
  if(!words.length) return esc(text);
  const re=new RegExp(`(${words.join("|")})`,"ig");
  return text.split(re).map((p,i)=>i%2?`<mark>${esc(p)}</mark>`:esc(p)).join("");
}

// ---------- rendering ----------
function row(c,query){
  const twins=(byName.get(c.name)||[]).length;
  const notes=[];
  if(query&&c.reason) notes.push(esc(c.reason));
  if(twins>1) notes.push(`${twins} companies share this name. Check the CIN and state`);
  return `<li class="row ${stClass(c.status)}">
    <div class="row-main">
      <h2 class="row-title"><button type="button" class="row-link" data-cin="${esc(c.company_number)}">${highlight(c.name,query)}</button></h2>
      ${c.old_name?`<p class="former">Formerly ${highlight(c.old_name,query)}</p>`:""}
      ${notes.length?`<p class="why">${query&&c.reason?CHECK:""}<span>${notes.join(" · ")}</span></p>`:""}
    </div>
    <dl class="facts">
      <div><dt>Company number (CIN)</dt><dd class="mono">${esc(c.company_number)}</dd></div>
      <div><dt>State</dt><dd>${esc(c.state)}</dd></div>
      <div><dt>Incorporated</dt><dd>${dateFmt(c.incorporated)}</dd></div>
      <div><dt>Paid-up capital</dt><dd>${inrShort(c.paid_up_capital_inr)}</dd></div>
    </dl>
    <div class="row-status">${statusLabel(c.status)}</div>
  </li>`;
}
function countBy(list,key){const m=new Map();for(const c of list)m.set(c[key],(m.get(c[key])||0)+1);return m;}
// Option labels show how many results each choice would give, e.g. "Karnataka (62)".
function updateOptionCounts(select,counts,allLabel,total){
  for(const o of select.options){
    if(!o.value){o.textContent=`${allLabel} (${total})`;continue;}
    o.textContent=`${o.value} (${counts.get(o.value)||0})`;
  }
}

function renderTabs(counts,total){
  const tab=(value,label,n,cls)=>`<button type="button" class="status-tab ${cls}" data-status="${esc(value)}"
    aria-pressed="${status===value}" ${n||status===value?"":"disabled"}>${esc(label)} <span class="n">${n.toLocaleString("en-IN")}</span></button>`;
  els.tabs.innerHTML=tab("","All",total,"st-all")+statuses.map(s=>tab(s,s,counts.get(s)||0,stClass(s))).join("");
}

// Page numbers with gaps: 1 … 4 5 6 … 20
function pageList(cur,last){
  const set=new Set([1,last,cur-1,cur,cur+1].filter(n=>n>=1&&n<=last));
  const out=[];let prev=0;
  for(const n of [...set].sort((a,b)=>a-b)){ if(n-prev>1) out.push("gap"); out.push(n); prev=n; }
  return out;
}
function renderPager(total,last,from,to){
  els.pager.hidden=last<=1;
  if(last<=1){els.pager.innerHTML="";return;}
  const btn=(n,label,aria,dis)=>`<li><button type="button" class="page-btn" data-page="${n}" aria-label="${aria}" ${dis?"disabled":""}>${label}</button></li>`;
  els.pager.innerHTML=`<span class="pager-info">Page ${page} of ${last}</span>
    <ul class="pages">
      ${btn(page-1,"‹ Previous","Previous page",page===1)}
      ${pageList(page,last).map(n=>n==="gap"?`<li class="page-gap" aria-hidden="true">…</li>`:
        `<li><button type="button" class="page-btn" data-page="${n}" aria-label="Page ${n}" ${n===page?'aria-current="page"':""}>${n}</button></li>`).join("")}
      ${btn(page+1,"Next ›","Next page",page===last)}
    </ul>`;
}

function render({scroll=false}={}){
  const query=els.q.value.trim();
  const hasQuery=!!query;
  const state=els.state.value;
  // One unfiltered search; filters and counts are applied on top of it.
  const all=searchCompanies(companies,{query,sort:els.sort.value,limit:Infinity});
  const inState=all.results.filter(c=>!state||c.state===state);
  const inStatus=all.results.filter(c=>!status||c.status===status);
  const matches=inState.filter(c=>!status||c.status===status);
  renderTabs(countBy(inState,"status"),inState.length);
  updateOptionCounts(els.state,countBy(inStatus,"state"),"All states",inStatus.length);

  const total=matches.length,last=Math.max(1,Math.ceil(total/PAGE));
  page=Math.min(Math.max(1,page),last);
  const from=(page-1)*PAGE,pageRows=matches.slice(from,from+PAGE);
  els.skeleton.hidden=true;
  els.clear.hidden=!query;
  els.reset.hidden=!(query||state||status||els.sort.value!=="relevance");
  els.count.innerHTML=total
    ?`Showing <strong>${from+1}–${from+pageRows.length}</strong> of <strong>${total.toLocaleString("en-IN")}</strong> ${total===1?"company":"companies"}${hasQuery?` matching “${esc(query)}”`:""}`
    :"";
  els.wrap.hidden=!total;
  els.results.innerHTML=pageRows.map(c=>row(c,hasQuery?query:"")).join("");
  renderPager(total,last);
  els.empty.hidden=!!total;
  if(!total) els.empty.innerHTML=emptyState(query,hasQuery,all,state||status);
  if(scroll){
    els.count.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
    els.results.querySelector(".row-link")?.focus({preventScroll:true});
  }

  const p=new URLSearchParams();
  if(query)p.set("q",query); if(state)p.set("state",state); if(status)p.set("status",status);
  if(els.sort.value!=="relevance")p.set("sort",els.sort.value);
  if(page>1)p.set("page",page);
  history.replaceState(null,"",p.toString()?"?"+p:location.pathname);
}
function emptyState(query,hasQuery,all,filtered){
  // Matches exist, the filters are hiding them.
  if(filtered&&all.total){
    return `<h2>No results with these filters</h2>
      <p>${all.total} ${all.total===1?"company matches":"companies match"}${hasQuery?` “${esc(query)}”`:""} in other states or statuses.</p>
      <button type="button" class="btn" data-clear-filters>Clear filters</button>`;
  }
  const sugg=all.suggestions.filter((s,i,a)=>a.findIndex(x=>x.name===s.name)===i);
  return `<h2>No companies match “${esc(query)}”</h2>
    <p>Things to try:</p>
    <ul>
      <li>Check the spelling, or type only the first word of the name</li>
      <li>Leave out words like “Private Limited” or “India”</li>
      <li>Search by company number (CIN). Part of it is enough, e.g. <span class="mono">U77625KA</span></li>
    </ul>
    ${sugg.length?`<p class="suggest-title">Did you mean</p>
      <ul class="suggest">${sugg.map(s=>`<li><button type="button" class="link" data-suggest="${esc(s.name)}">${esc(s.name)}</button></li>`).join("")}</ul>`:""}`;
}

function openDetail(cin){
  const c=companies.find(x=>x.company_number===cin); if(!c) return;
  const d=decodeCin(c.company_number);
  const age=yearsSince(c.incorporated);
  const twins=(byName.get(c.name)||[]).filter(x=>x!==c);
  const formerOf=(byOldName.get(c.name)||[]).filter(x=>x!==c);
  const twinRows=list=>`<table class="twin-table"><thead><tr><th>CIN</th><th>State</th><th>Incorporated</th><th>Status</th></tr></thead><tbody>
    ${list.map(t=>`<tr><td><button type="button" class="link mono" data-open="${esc(t.company_number)}">${esc(t.company_number)}</button></td>
      <td>${esc(t.state)}</td><td>${dateFmt(t.incorporated)}</td><td>${statusLabel(t.status)}</td></tr>`).join("")}</tbody></table>`;
  els.detailBody.innerHTML=`${statusLabel(c.status)}
    <h2 id="detailTitle">${esc(c.name)}</h2>
    ${c.old_name?`<p class="former">Formerly ${esc(c.old_name)}</p>`:""}
    <dl class="detail-list">
      <dt>Company number (CIN)</dt>
      <dd><span class="mono" id="detailCin">${esc(c.company_number)}</span>
        <button type="button" class="copy-btn" data-copy="${esc(c.company_number)}">Copy</button></dd>
      <dt>Status</dt><dd>${esc(c.status)}</dd>
      <dt>State of registration</dt><dd>${esc(c.state)}</dd>
      <dt>Date of incorporation</dt><dd>${dateFmt(c.incorporated)} (${age} ${age===1?"year":"years"} ago)</dd>
      <dt>Paid-up capital</dt><dd>${inrFull(c.paid_up_capital_inr)} (${inrShort(c.paid_up_capital_inr)})</dd>
      ${d?`<dt>Company type</dt><dd>${d.type}, ${d.listed.toLowerCase()}</dd>`:""}
      ${c.old_name?`<dt>Former name</dt><dd>${esc(c.old_name)}</dd>`:""}
    </dl>
    ${twins.length?`<section class="twins"><h3>${twins.length} other ${twins.length===1?"company has":"companies have"} the same name</h3>
      <p>They are different companies. Use the CIN to tell them apart.</p>${twinRows(twins)}</section>`:""}
    ${formerOf.length?`<section class="twins"><h3>Former name of ${formerOf.length===1?"another company":formerOf.length+" other companies"}</h3>
      <p>${formerOf.length===1?"This company":"These companies"} used to be called “${esc(c.name)}”.</p>${twinRows(formerOf)}</section>`:""}`;
  if(!els.detail.open) els.detail.showModal();
  els.detail.scrollTop=0;
}

// ---------- data ----------
// Small CSV parser: handles quoted fields, escaped quotes and CRLF.
function parseCsv(text){
  const rows=[];let row=[],cell="",quoted=false;
  text=text.replace(/^\uFEFF/,"");
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(quoted){ if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;} else if(ch==='"')quoted=false; else cell+=ch; }
    else if(ch==='"')quoted=true;
    else if(ch===","){row.push(cell);cell="";}
    else if(ch==="\n"){row.push(cell);rows.push(row);row=[];cell="";}
    else if(ch!=="\r")cell+=ch;
  }
  if(cell||row.length){row.push(cell);rows.push(row);}
  const head=rows.shift().map(h=>h.trim());
  return rows.filter(r=>r.length===head.length)
    .map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i].trim()])));
}

async function init(){
  els.empty.hidden=true; els.skeleton.hidden=false; els.count.textContent="Loading companies…";
  try{
    const res=await fetch("companies.csv");
    if(!res.ok) throw new Error(res.status);
    companies=parseCsv(await res.text()).map(prepare);
    if(!companies.length) throw new Error("empty");
  }catch{
    els.skeleton.hidden=true; els.count.textContent="";
    els.empty.hidden=false;
    els.empty.innerHTML=`<h2>The company list could not be loaded</h2>
      <p>Check your internet connection and try again.</p>
      <button type="button" class="btn" data-retry>Try again</button>`;
    return;
  }
  byName=new Map();byOldName=new Map();
  for(const c of companies){
    (byName.get(c.name)||byName.set(c.name,[]).get(c.name)).push(c);
    if(c.old_name)(byOldName.get(c.old_name)||byOldName.set(c.old_name,[]).get(c.old_name)).push(c);
  }
  // Tabs in a fixed, meaningful order; any unexpected status is appended.
  const ORDER=["Active","Under Liquidation","Strike Off","Amalgamated"];
  const seen=[...new Set(companies.map(c=>c.status))];
  statuses=[...ORDER.filter(s=>seen.includes(s)),...seen.filter(s=>!ORDER.includes(s)).sort()];
  [...new Set(companies.map(c=>c.state))].sort()
    .forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;els.state.append(o);});
  const p=new URLSearchParams(location.search);
  els.q.value=(p.get("q")||"").slice(0,120);
  const pick=(el,v)=>{el.value=[...el.options].some(o=>o.value===v)?v:"";};
  pick(els.state,p.get("state")||"");
  status=statuses.includes(p.get("status"))?p.get("status"):"";
  page=Math.max(1,parseInt(p.get("page"),10)||1);
  pick(els.sort,p.get("sort")||"relevance"); if(!els.sort.value)els.sort.value="relevance";
  render();
}

// ---------- events ----------
const fresh=()=>{page=1;render();};
els.q.addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(fresh,80);});
$("searchForm").addEventListener("submit",e=>{e.preventDefault();clearTimeout(timer);fresh();els.q.blur();});
els.clear.addEventListener("click",()=>{els.q.value="";fresh();els.q.focus();});
[els.state,els.sort].forEach(el=>el.addEventListener("change",fresh));
els.tabs.addEventListener("click",e=>{const b=e.target.closest("[data-status]");if(!b||b.disabled)return;status=b.dataset.status;fresh();});
els.pager.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(!b||b.disabled)return;page=+b.dataset.page;render({scroll:true});});
els.reset.addEventListener("click",()=>{els.q.value="";els.state.value="";status="";els.sort.value="relevance";fresh();els.q.focus();});
els.results.addEventListener("click",e=>{const b=e.target.closest("[data-cin]");if(b)openDetail(b.dataset.cin);});
els.empty.addEventListener("click",e=>{
  if(e.target.closest("[data-retry]")) return init();
  if(e.target.closest("[data-clear-filters]")){els.state.value="";status="";fresh();return;}
  const s=e.target.closest("[data-suggest]"); if(s){els.q.value=s.dataset.suggest;fresh();}
});
document.querySelectorAll("[data-example]").forEach(b=>b.addEventListener("click",()=>{els.q.value=b.dataset.example;fresh();}));
$("detailClose").addEventListener("click",()=>els.detail.close());
els.detail.addEventListener("click",async e=>{
  if(e.target===els.detail) return els.detail.close();   // click on backdrop
  const o=e.target.closest("[data-open]"); if(o) return openDetail(o.dataset.open);
  const b=e.target.closest("[data-copy]"); if(!b) return;
  try{ await navigator.clipboard.writeText(b.dataset.copy); }
  catch{ const r=document.createRange(); r.selectNodeContents($("detailCin")); const s=getSelection(); s.removeAllRanges(); s.addRange(r); }
  b.textContent="Copied"; b.classList.add("done");
  setTimeout(()=>{b.textContent="Copy";b.classList.remove("done");},1600);
});
document.addEventListener("keydown",e=>{
  const tag=document.activeElement?.tagName;
  if(e.key==="/"&&!els.detail.open&&!["INPUT","SELECT","TEXTAREA"].includes(tag)){e.preventDefault();els.q.focus();els.q.select();}
});
init();
