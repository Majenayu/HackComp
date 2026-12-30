// Accuracy report over all 600 rows: where does the intended company rank?
// Run: node tests/accuracy.mjs
import {readFileSync} from "node:fs";
import {prepare,searchCompanies} from "../search.js";
const L=readFileSync(new URL("../companies.csv",import.meta.url),"utf8").trim().split("\n"),H=L[0].split(",");
const R=L.slice(1).map(l=>{const v=l.split(",");return Object.fromEntries(H.map((h,i)=>[h,v[i]]))});
const C=R.map(prepare);
const find=(q,o={})=>searchCompanies(C,{query:q,limit:600,...o});
const rank=(q,cin)=>{const r=find(q).results;const i=r.findIndex(x=>x.company_number===cin);return i};
let rng=1;const rnd=n=>{rng=(rng*1103515245+12345)&0x7fffffff;return rng%n};
function typo(s){const w=s.split(" ");const k=rnd(w.length-0);let t=w[k];if(t.length<4)return s;const p=1+rnd(t.length-2);const m=rnd(3);
 if(m===0)t=t.slice(0,p)+t.slice(p+1);else if(m===1)t=t.slice(0,p)+t[p+1]+t[p]+t.slice(p+2);else t=t.slice(0,p)+"x"+t.slice(p+1);w[k]=t;return w.join(" ")}
const stats=(label,qs)=>{let top1=0,top5=0,top10=0,miss=0,ex=[];for(const [q,cin] of qs){const i=rank(q,cin);if(i===0)top1++;if(i>=0&&i<5)top5++;if(i>=0&&i<10)top10++;if(i<0){miss++;if(ex.length<5)ex.push(q)}}
 console.log(label.padEnd(26),"n="+qs.length,"top1",(100*top1/qs.length).toFixed(1)+"%","top5",(100*top5/qs.length).toFixed(1)+"%","top10",(100*top10/qs.length).toFixed(1)+"%","missing",miss,ex)};
stats("exact name",R.map(r=>[r.name,r.company_number]));
stats("name no Pvt Ltd",R.map(r=>[r.name.replace(/ (Private )?Limited$/,"").replace(/ India$/,""),r.company_number]));
stats("typo in name",R.map(r=>[typo(r.name),r.company_number]));
stats("typo, short name",R.map(r=>[typo(r.name.replace(/ (Private )?Limited$/,"")),r.company_number]));
const O=R.filter(r=>r.old_name);
stats("exact old name",O.map(r=>[r.old_name,r.company_number]));
stats("typo old name",O.map(r=>[typo(r.old_name),r.company_number]));
stats("full CIN",R.map(r=>[r.company_number,r.company_number]));
stats("lowercase CIN",R.map(r=>[r.company_number.toLowerCase(),r.company_number]));
stats("CIN prefix 10",R.map(r=>[r.company_number.slice(0,10),r.company_number]));
stats("CIN last 6 (serial)",R.map(r=>[r.company_number.slice(-6),r.company_number]));
stats("CIN typo 1 char",R.map(r=>{const c=r.company_number;return [c.slice(0,8)+(c[8]==="9"?"8":"9")+c.slice(9),c]}));
// precision: ensure old-name hits are labelled
const q="Everline Foods";console.log(find(q).results.map(r=>r.name+" | "+r.reason));
// gibberish false positives
let fp=0;for(let i=0;i<200;i++){let s="";for(let k=0;k<8;k++)s+="bcdfghjklmnpqrstvwxz"[rnd(20)];if(find(s).total>0)fp++}console.log("gibberish false positives /200:",fp);
const t0=performance.now();for(let i=0;i<50;i++)find("Kaveriya Tradng");console.log("ms/query",((performance.now()-t0)/50).toFixed(1));
console.log("CIN prefix L:",R.filter(r=>r.company_number[0]==="L").length);

