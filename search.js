// Pure search engine for FileSure Company Search.
// No DOM, no network: unit-tested in tests/search.test.mjs, reused by app.js.

const STOP = new Set(["private","pvt","limited","ltd","india","company","co","the","and","of"]);
const ABBR = { pvt:"private", ltd:"limited", ind:"india" };
const MAX_QUERY = 120;   // same as the input's maxlength
const MAX_TOKENS = 8;    // real company names have at most ~6 words

export function normalize(s=""){
  return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
}
export function tokens(s=""){
  return normalize(s).split(" ").filter(Boolean).map(t=>ABBR[t]||t);
}
function coreTokens(s=""){ return tokens(s).filter(t=>!STOP.has(t)); }
// Long filler words people misspell ("Inda", "Privte", "Limted"): treat as filler too.
const LONG_STOP=["private","limited","india","company"];
const nearStop=t=>t.length>=4&&LONG_STOP.some(w=>Math.abs(w.length-t.length)<=1&&editDistance(t,w)<=1);
function compact(s=""){ return normalize(s).replace(/ /g,""); }

// Damerau-Levenshtein (handles transposed letters, the commonest typo)
export function editDistance(a,b){
  const m=a.length,n=b.length;
  if(!m) return n; if(!n) return m;
  const d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);
  for(let j=0;j<=n;j++) d[0][j]=j;
  for(let i=1;i<=m;i++) for(let j=1;j<=n;j++){
    const cost=a[i-1]===b[j-1]?0:1;
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+cost);
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])
      d[i][j]=Math.min(d[i][j],d[i-2][j-2]+cost);
  }
  return d[m][n];
}
function trigrams(s){
  const c="  "+compact(s)+" ", out=new Set();
  for(let i=0;i<c.length-2;i++) out.add(c.slice(i,i+3));
  return out;
}
function overlap(A,B){
  if(!A.size||!B.size) return 0;
  let hit=0; for(const t of A) if(B.has(t)) hit++;
  return hit/Math.max(A.size,B.size);
}
// 0..1 similarity for one query token vs one name token
function tokenScore(q,t){
  if(q===t) return 1;
  if(t.startsWith(q)&&q.length>=3) return 0.92;
  if(q.startsWith(t)&&t.length>=3) return 0.88;
  const allowed=q.length<=4?1:q.length<=7?2:3;
  // Length gap alone exceeds the allowed typos: skip the expensive distance.
  if(Math.abs(q.length-t.length)<=allowed){
    const dist=editDistance(q,t);
    if(dist<=allowed) return 1-dist/(Math.max(q.length,t.length)+1);
  }
  return overlap(trigrams(q),trigrams(t))*0.7;
}

// Run once per company when the CSV loads.
export function prepare(c){
  const old=c.old_name||"";
  return {...c,
    _name:normalize(c.name), _old:normalize(old),
    _cin:compact(c.company_number),
    _nameTok:coreTokens(c.name), _oldTok:coreTokens(old),
    _nameJoin:coreTokens(c.name).join(""), _oldJoin:coreTokens(old).join(""),
    _nameTri:trigrams(c.name), _oldTri:trigrams(old)};
}

// Run once per search: everything that depends only on the query.
function prepareQuery(rawQuery){
  const raw=String(rawQuery??"").slice(0,MAX_QUERY);
  const q=normalize(raw), qc=q.replace(/ /g,"");
  let core=coreTokens(raw);
  const kept=core.filter(t=>!nearStop(t));
  if(kept.length) core=kept;
  const toks=(core.length?core:tokens(raw)).slice(0,MAX_TOKENS);
  return {q, qc,
    // Text was typed but has no letters or digits (e.g. "!!!", emoji): matches nothing.
    blank:!raw.trim(),
    join:toks.join(""),
    isCin: qc.length>=4 && /\d/.test(qc),
    isFullCin: /^[lu]\d{5}[a-z]{2}\d{4}[a-z]{3}\d{6}$/.test(qc) || (qc.length>=19&&qc.length<=23&&/^[lu]\d/.test(qc)),
    toks,
    tri:trigrams(raw),
    cache:new Map()};   // token-pair scores; names reuse a small vocabulary
}
function pairScore(Q,a,b){
  const k=a+"|"+b; let s=Q.cache.get(k);
  if(s===undefined){ s=tokenScore(a,b); Q.cache.set(k,s); }
  return s;
}

function scorePrepared(c,Q){
  const {q,qc}=Q;
  if(Q.blank) return {score:1,reason:""};
  if(!q) return {score:0,reason:""};
  // Company number: exact > prefix > substring (people paste partial CINs)
  if(Q.isCin){
    if(c._cin===qc) return {score:1000,reason:"Exact company number"};
    if(c._cin.startsWith(qc)) return {score:900,reason:"Company number starts with this"};
    if(c._cin.includes(qc)) return {score:800,reason:"Company number contains this"};
    // A full CIN with one or two characters wrong (a common copy/typing slip).
    if(Q.isFullCin){
      const d=editDistance(qc,c._cin);
      if(d<=2) return {score:760-d*20,reason:`Company number, ${d} character${d>1?"s":""} different`};
    }
  }
  let best={score:0,reason:""};
  const consider=(score,reason)=>{ if(score>best.score) best={score,reason}; };
  for(const [field,toks,tri,label,joined] of [[c._name,c._nameTok,c._nameTri,"name",c._nameJoin],[c._old,c._oldTok,c._oldTri,"old name",c._oldJoin]]){
    if(!field) continue;
    if(field===q) consider(700,label==="name"?"Exact name":"Exact old name");
    else if(field.startsWith(q)) consider(620,`Starts with your search (${label})`);
    else if(field.includes(q)) consider(560,`Found in ${label}`);
    // Token match: every meaningful query token should find a partner.
    const qt=Q.toks;
    if(qt.length&&toks.length){
      let sum=0,weakest=1,typo=false;
      for(const t of qt){
        let s=0; for(const ct of toks) s=Math.max(s,pairScore(Q,t,ct));
        sum+=s; weakest=Math.min(weakest,s); if(s<1&&s>=0.6) typo=true;
      }
      const avg=sum/qt.length;
      if(weakest>=0.55){
        const base=label==="name"?500:470;
        consider(base*avg+(qt.length>1?40:0),
          typo?`Close spelling match (${label})`:`Matched ${label}`);
      }
    }
    // Words run together or split wrongly ("kaveriyatrading", "kaveri ya trading").
    const J=Q.join;
    if(J.length>=5&&joined){
      if(joined.startsWith(J)) consider(600,`Starts with your search (${label})`);
      else if(joined.includes(J)) consider(540,`Found in ${label}`);
      else if(J.length>=8&&best.score<450&&joined[0]===J[0]&&joined.length>=J.length-1){
        let d=9; for(let n=J.length-1;n<=J.length+1;n++) d=Math.min(d,editDistance(J,joined.slice(0,n)));
        if(d<=(J.length>=12?2:1)) consider(520-d*30,`Close spelling match (${label})`);
      }
    }
    const t=overlap(Q.tri,tri);
    if(t>=0.45) consider(380*t,`Similar ${label}`);
  }
  return best;
}

// Returns {score, reason}. The reason is shown to the user ("Matched old name").
export function scoreCompany(c, rawQuery){ return scorePrepared(c,prepareQuery(rawQuery)); }

export function searchCompanies(companies, {query="",state="",status="",sort="relevance",limit=30}={}){
  const Q=prepareQuery(query);
  const pool=companies.filter(c=>(!state||c.state===state)&&(!status||c.status===status));
  const scored=pool.map(c=>({...c,...scorePrepared(c,Q)}));
  const results=scored.filter(r=>Q.blank||r.score>=200);
  const by={
    relevance:(a,b)=>b.score-a.score||a.name.localeCompare(b.name),
    newest:(a,b)=>b.incorporated.localeCompare(a.incorporated),
    oldest:(a,b)=>a.incorporated.localeCompare(b.incorporated),
    capital:(a,b)=>Number(b.paid_up_capital_inr)-Number(a.paid_up_capital_inr),
    name:(a,b)=>a.name.localeCompare(b.name),
  };
  results.sort(by[sort]||by.relevance);
  // Near-miss suggestions for the empty state: best scores below the cut.
  let suggestions=[];
  if(!Q.blank&&!results.length){
    suggestions=scored.sort((a,b)=>b.score-a.score).slice(0,5).filter(r=>r.score>40);
  }
  return {total:results.length,results:results.slice(0,limit),suggestions};
}
