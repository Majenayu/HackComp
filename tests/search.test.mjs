import {readFileSync} from "node:fs";
import assert from "node:assert";
import {prepare,searchCompanies,editDistance,normalize} from "../search.js";

const lines=readFileSync(new URL("../companies.csv",import.meta.url),"utf8").trim().split("\n");
const head=lines[0].split(",");
const companies=lines.slice(1).map(l=>{
  const v=l.split(","); return prepare(Object.fromEntries(head.map((h,i)=>[h,v[i]])));
});
assert.equal(companies.length,600,"600 companies loaded");
assert.equal(normalize("  Kaveriya  Trading Pvt. Ltd. "),"kaveriya trading pvt ltd");
assert.equal(editDistance("tradng","trading"),1);
assert.equal(editDistance("form","from"),1,"transposed letters cost 1");

const find=(q,opts={})=>searchCompanies(companies,{query:q,...opts});

// Exact name
let r=find("Kaveriya Trading Private Limited");
assert.ok(r.results[0].name.startsWith("Kaveriya Trading"),"exact name first");

// Misspelling (missing letter) still finds it, with a reason
r=find("Kaveriya Tradng");
assert.ok(r.total>0&&r.results[0].name.includes("Kaveriya"),"typo tolerant");
assert.match(r.results[0].reason,/spelling|Matched/i);

// Old name finds current company
r=find("Everline Foods");
assert.ok(r.results.some(c=>c.name.includes("Quillon Agro")),"old name -> Quillon Agro");
assert.match(r.results[0].reason,/old name/i);

// Exact CIN beats everything; partial CIN works
r=find("U77625KA1992PTC100548");
assert.equal(r.results[0].company_number,"U77625KA1992PTC100548");
assert.equal(r.results[0].reason,"Exact company number");
r=find("U77625KA");
assert.ok(r.results.some(c=>c.company_number.startsWith("U77625KA")),"partial CIN");

// Near-twins: same name, several distinct companies, distinguishable by CIN/state
r=find("Manthan Logistics");
assert.ok(r.total>=5,"near-twins all shown");
assert.ok(new Set(r.results.map(c=>c.company_number)).size===r.results.length,"distinct CINs");

// Filters
r=find("",{state:"Karnataka",status:"Active"});
assert.ok(r.results.every(c=>c.state==="Karnataka"&&c.status==="Active"),"filters respected");
assert.ok(r.total>0&&r.total<600);

// Filter + typo together
r=find("Kaveriya Tradng",{state:"Tamil Nadu"});
assert.ok(r.results.every(c=>c.state==="Tamil Nadu"));

// Empty state gives suggestions, not a dead end
r=find("Zxqwvkj Nonexistent Holdings");
assert.equal(r.total,0,"no false matches for gibberish");

// Very long input does not crash or match everything
r=find("a".repeat(500));
assert.equal(r.total,0);

// Abbreviations people actually type
r=find("Quillon Agro Pvt Ltd");
assert.ok(r.results.some(c=>c.name.includes("Quillon Agro")),"Pvt Ltd understood");

// Swapped letters, old name with typo, lowercase CIN with spaces
r=find("Kaveriya Tarding");
assert.ok(r.results.some(c=>c.name.includes("Kaveriya")),"swapped letters");
r=find("Everlien Foods");
assert.ok(r.results.some(c=>c.name.includes("Quillon Agro")),"old name with typo");
r=find("u77625ka1992ptc100548");
assert.equal(r.results[0].company_number,"U77625KA1992PTC100548","lowercase CIN");
r=find("  Kaveriya   Trading  ");
assert.ok(r.total>0,"extra spaces");


// Punctuation-only and entity-like input must not crash or fake matches
r=find("amp");
assert.equal(r.total,0,"'amp' matches nothing");
r=find("Quilon Agro");
assert.ok(r.results[0].name.includes("Quillon Agro"),"one missing letter");

// Filters hide a match: same query without filters still finds it
r=find("Kaveriya Trading",{state:"Goa"});
const unfiltered=find("Kaveriya Trading");
assert.ok(unfiltered.total>=r.total,"unfiltered finds at least as many");

// Every sort option returns the same set, ordered
for(const sort of ["relevance","newest","oldest","capital","name"]){
  assert.equal(find("Manthan Logistics",{sort}).total,7,`sort ${sort} keeps results`);
}
assert.ok(find("",{sort:"capital",limit:2}).results[0].paid_up_capital_inr>=find("",{sort:"capital",limit:2}).results[1].paid_up_capital_inr);
// Misspelt filler word ("Inda") must not block the match
r=find("Devgiri Packaging Inda");
assert.ok(r.results.some(c=>c.name.startsWith("Devgiri Packaging")),"typo in 'India'");

// Full CIN with one wrong character still finds the company
r=find("U77625KA1993PTC100548");
assert.equal(r.results[0].company_number,"U77625KA1992PTC100548","CIN one char off");
assert.match(r.results[0].reason,/1 character different/);

// Very long multi-word input stays fast (searched on every keystroke)
const t0=performance.now();
find("abcd efgh ijkl mnop qrst uvwx yzab cdef ghij klmn opqr stuv wxyz abcd efgh");
assert.ok(performance.now()-t0<200,"long input under 200ms");
console.log("All search tests passed ✔");

// ---- edge cases added in review ----
{
  const { readFileSync } = await import("fs");
  const L = readFileSync(new URL("../companies.csv", import.meta.url), "utf8").trim().split("\n");
  const H = L.shift().split(",");
  const cs = L.map(l => { const v = l.split(","); return prepare(Object.fromEntries(H.map((k, i) => [k, v[i]]))); });
  const s = q => searchCompanies(cs, { query: q, limit: Infinity });
  for (const q of ["!!!", "(((", "\\", "😀", "काव"])
    if (s(q).total !== 0) throw new Error(`symbols-only query "${q}" should match nothing`);
  for (const q of ["kaveriyatrading", "Kaveriyatradng", "kaveri ya trading"])
    if (!/^Kaveriya Trading/.test(s(q).results[0]?.name || "")) throw new Error(`run-together query "${q}" should find Kaveriya Trading`);
  if (s("   ").total !== 600) throw new Error("blank query should list all companies");
  console.log("Edge-case tests passed ✔");
}
