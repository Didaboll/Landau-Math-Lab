import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
// P05 design-contract tests, not production schema validator or learning engine.
function assert(ok,msg){if(!ok)throw Error(msg);}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function matches(s,x,root){
  const known=new Set(["$ref","type","enum","const","pattern","minLength","maxLength","minimum","maximum","items","minItems","maxItems","uniqueItems","properties","required","additionalProperties","oneOf"]);
  for(const k of Object.keys(s))assert(known.has(k),"Untested schema keyword "+k);
  if(s.$ref){const def=root.$defs[s.$ref.replace("#/$defs/","")];assert(def,"Bad ref "+s.$ref);return matches(def,x,root);}
  if(s.oneOf)return s.oneOf.filter(a=>matches(a,x,root)).length===1;
  if(Object.hasOwn(s,"const")&&!same(x,s.const))return false;
  if(s.enum&&!s.enum.some(v=>same(v,x)))return false;
  if(s.type==="null"&&x!==null)return false;
  if(s.type==="string"&&typeof x!=="string")return false;
  if(s.type==="boolean"&&typeof x!=="boolean")return false;
  if(s.type==="number"&&(typeof x!=="number"||!Number.isFinite(x)))return false;
  if(s.type==="integer"&&!Number.isSafeInteger(x))return false;
  if(s.type==="array"&&!Array.isArray(x))return false;
  if(s.type==="object"&&(!x||typeof x!=="object"||Array.isArray(x)))return false;
  if(typeof x==="string"&&((s.pattern&&!new RegExp(s.pattern,"u").test(x))||(s.minLength!==undefined&&[...x].length<s.minLength)||(s.maxLength!==undefined&&[...x].length>s.maxLength)))return false;
  if(typeof x==="number"&&((s.minimum!==undefined&&x<s.minimum)||(s.maximum!==undefined&&x>s.maximum)))return false;
  if(Array.isArray(x)){if(x.length<(s.minItems||0)||x.length>(s.maxItems??Infinity))return false;if(s.uniqueItems&&new Set(x.map(v=>JSON.stringify(v))).size!==x.length)return false;if(s.items&&!x.every(v=>matches(s.items,v,root)))return false;}
  if(x&&s.type==="object"){if(s.required.some(k=>!Object.hasOwn(x,k)))return false;for(const k of Object.keys(x)){if(!Object.hasOwn(s.properties,k)){if(s.additionalProperties===false)return false;}else if(!matches(s.properties[k],x[k],root))return false;}}
  return true;
}
function key(r){return r.id+"@"+r.revision;}
function semantic(x,reg,fixtures){
  const ids=new Set(reg.chapters.map(r=>r[0]));
  const check=(v,m)=>assert(v,m);
  const c=x.kind==="content"?x:fixtures.content;
  const records=[...c.subtopics,...c.skills,...c.external,...c.elements,...c.physics,...c.tasks,...c.solutions,...c.models,...c.sources,...c.verification];
  const m=new Map(records.map(r=>[key(r),r]));check(m.size===records.length,"duplicate revision ID");
  const resolve=r=>{check(m.has(key(r)),"missing reference "+key(r));return m.get(key(r));};
  if(x.kind==="content"){
    check(ids.has(c.chapter.id)&&c.chapter.registryBlob===c.registryBlob,"invalid chapter/registry");
    for(const a of [...c.subtopics,...c.elements,...c.physics,...c.tasks,...c.models])check(a.chapter===c.chapter.id,"chapter mismatch");
    for(const r of [...c.chapter.subtopics,...c.chapter.skills,...c.chapter.external])resolve(r);
    for(const a of c.subtopics)for(const r of [...a.elements,...a.skills])resolve(r);
    for(const a of [...c.elements,...c.physics,...c.tasks,...c.models]){resolve(a.subtopic);for(const r of [...a.sources,...(a.skills||[])])resolve(r);}
    for(const a of c.tasks){const s=resolve(a.solution);check(key(s.task)===key(a),"solution back reference");if(a.variantOf)resolve(a.variantOf);if(a.answer.kind==="choice"){const opts=new Set(a.answer.options.map(o=>o.id));check(opts.size===a.answer.options.length&&a.answer.correctIds.every(v=>opts.has(v))&&(a.answer.multiple||a.answer.correctIds.length===1),"choice keys");}}
    for(const a of c.solutions){resolve(a.task);for(const r of a.sources)resolve(r);check(new Set(a.rubric.map(v=>v.id)).size===a.rubric.length,"rubric ids");check(a.hints.every((v,i)=>v.order===i+1),"hint order");}
    for(const a of c.models){for(const p of a.parameters)check(p.min<=p.default&&p.default<=p.max&&p.step>0,"model parameter bounds");}
    for(const v of c.verification){const subject=resolve(v.subject);check(subject.contentHash===v.subjectHash,"stale verification");const pass=new Set(v.evidence.filter(e=>e.result==="pass").map(e=>e.kind));if(v.status==="analytical"||v.status==="both")check(pass.has("analytical"),"missing analytic evidence");if(v.status==="computational"||v.status==="both")check(pass.has("computational"),"missing computational evidence");}
    const nodes=[...c.elements,...c.skills,...c.external];const visiting=new Set(),done=new Set();
    function dfs(a){const k=key(a);check(!visiting.has(k),"proof/skill cycle");if(done.has(k))return;visiting.add(k);const refs=[...(a.dependencies||[]),...(a.prerequisiteSkills||[]),...(a.proof?.external||[]),...(a.proof?.steps||[]).flatMap(s=>s.dependencies)];for(const r of refs)dfs(resolve(r));visiting.delete(k);done.add(k);}
    nodes.forEach(dfs);
  }
  if(x.kind==="exam_bank")for(const e of x.blueprints){check(e.count<=e.pool.length,"exam pool count");check(e.chapters.every(id=>ids.has(id)),"exam chapter");if(e.mandatory)check(e.hints==="hidden"&&e.solutions==="after_submit","mandatory reveal");for(const r of e.pool){const t=resolve(r);check(e.chapters.includes(t.chapter)&&e.levels.includes(t.level),"exam filter");if(e.mandatory)for(const q of [r,t.solution])check(c.verification.some(v=>key(v.subject)===key(q)&&v.subjectHash===resolve(q).contentHash&&["analytical","both"].includes(v.status)),"unverified mandatory task");}}
  if(x.kind==="progress_export"){check(new Set(x.attempts.map(a=>a.eventId)).size===x.attempts.length,"duplicate attempts");for(const a of x.attempts){check(a.autoPoints===null||a.autoPoints<=a.maxPoints,"score range");if(["unknown","not_applicable"].includes(a.autoResult))check(a.autoPoints===null,"unknown not zero");check(a.selfScores.reduce((n,v)=>n+v.points,0)<=a.maxPoints,"self score range");}}
  if(x.kind==="migration_map"){const keys=x.rows.map(r=>JSON.stringify([r.legacy.releaseDigest,r.legacy.entityType,r.legacy.legacyId]));check(new Set(keys).size===keys.length,"duplicate legacy");for(const r of x.rows){check(r.legacy.releaseDigest===x.sourceReleaseDigest,"wrong legacy release");if(r.progressPolicy==="eligible"){check(r.legacy.entityType==="task"&&r.targetIds.length===1&&["reuse","revise"].includes(r.disposition)&&["exact","equivalent_reviewed"].includes(r.equivalence)&&r.oldGradingHash&&r.oldGradingHash===r.newGradingHash&&r.reviewer&&r.reviewedAt,"ineligible migration credit");if(r.equivalence==="exact")check(r.oldContentHash&&r.oldContentHash===r.newContentHash,"exact content hash mismatch");}}}
  if(x.kind==="cas_response"){if(x.status==="confirmed")check(x.evidence.kind==="exact_proof","sampling not proof");if(x.status==="refuted")check(x.evidence.kind==="certified_counterexample","refutation not certified");}
  if(x.kind==="release_manifest")check(x.counts.accepted<=x.counts.implemented&&x.counts.implemented+x.counts.draft<=x.counts.planned&&x.counts.planned===436,"release counts");
}
function run(schema,fixtures,cases,reg){
 const results=[];
 for(const test of cases){const data=JSON.parse(JSON.stringify(fixtures[test.base]));for(const p of test.patches){let target=data;for(const k of p.path.slice(0,-1)){assert(!["__proto__","constructor","prototype"].includes(k),"bad fixture path");target=target[k];}const last=p.path[p.path.length-1];assert(!["__proto__","constructor","prototype"].includes(last),"bad fixture path");target[last]=p.value;}
 const shape=matches({oneOf:schema.oneOf},data,schema);let ok=shape;if(shape)try{semantic(data,reg,fixtures);}catch(e){ok=false;}
 assert(ok===test.expected,"Unexpected test "+test.name);if(test.phase==="shape")assert(!shape,"Expected structural rejection "+test.name);if(test.phase==="semantic")assert(shape&&!ok,"Expected semantic rejection "+test.name);results.push(test.name);}
 return results;
}

const root=fileURLToPath(new URL("../",import.meta.url));
const read=p=>JSON.parse(readFileSync(join(root,p),"utf8"));
const tests=run(read("schemas/v1/landau.schema.json"),read("tests/fixtures/p05/examples.json"),read("tests/fixtures/p05/cases.json"),read("docs/curriculum/registry.json"));
console.log(tests.length+" P05 contract fixture checks passed (limited schema subset; not production validation).");
