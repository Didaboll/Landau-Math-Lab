// OPT-01: no third-party packages. Run from repository root: node scripts/validate_curriculum.mjs [--check|--write|--self-test]
import {readFileSync, writeFileSync, renameSync, readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {join} from "node:path";

function assert(ok,msg){if(!ok)throw Error(msg);}

function planFromRoadmap(s){
  const plan=[];
  for(const l of s.split(/\r?\n/)){
    const m=l.match(/^\|\s*\d+\s*\|\s*([A-Z]{2,4})\s*\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|\s*C\d{3}–C\d{3}\s*\|$/u);
    if(m)plan.push({code:m[1],name:m[2].trim(),count:Number(m[3])});
  }
  assert(plan.length===25&&new Set(plan.map(p=>p.code)).size===25,"Expected FND + 24 disciplines");
  assert(plan.reduce((n,p)=>n+p.count,0)===436,"Current plan must total 436; amend validator only with approved plan change");
  assert(plan.every(p=>p.count>0&&p.count<100),"Invalid slot count");
  return plan;
}

function parseOutline(code,s){
  const found=[];let current=null;
  for(const line of s.split(/\r?\n/)){
    const h=line.match(/^### ([A-Z]{2,4}-\d{2}) — (.+)$/u);
    if(h){assert(h[1].startsWith(code+"-"),"Foreign heading "+h[1]);current={id:h[1],title:h[2].trim(),lines:[]};found.push(current);}
    else if(/^#{1,3} /.test(line))current=null;
    else if(current)current.lines.push(line);
  }
  return found.map(({id,title,lines})=>{
    const field=(re,required=true)=>{const a=lines.filter(l=>re.test(l));assert(a.length<2&&(!required||a.length===1),id+" invalid field "+re);return a.length?a[0].slice(a[0].indexOf(":")+1).trim():"";};
    const meta=field(/^- Раздел:/u),m=meta.match(/^([A-Z]{2,4}-[A-Z]+)\.\s*Уровень:\s*(I|II|III|IV|V)\.\s*Статус:\s*(.+)$/u);
    assert(m&&m[1].startsWith(code+"-"),id+" invalid metadata: "+meta);
    const raw=field(/^- (?:Предварительные обязательные|Обязательные(?: предварительные)?) главы:/u);
    const deps=[...raw.matchAll(/\b[A-Z]{2,4}-\d{2}\b/g)].map(x=>x[0]);
    assert(deps.length===new Set(deps).size,id+" duplicate prerequisite");
    assert(deps.length||/^нет(?:[ .(]|$)/u.test(raw),id+" empty/unparsed prerequisites: "+raw);
    const status=m[3].includes("outline_pending")?"outline_pending":"outline_detailed";
    assert(/^(?:planned(?: \/ outline_(?:pending|detailed))?|outline_(?:pending|detailed))\.?$/.test(m[3]),id+" unexpected status "+m[3]);
    const ts=lines.map(l=>l.match(/^(\d+)\. (.+)$/u)).filter(Boolean);
    assert(ts.every((t,i)=>Number(t[1])===i+1),id+" nonconsecutive topic numbering");
    if(status==="outline_detailed"){
      assert(ts.length>0,id+" missing topics");
      for(const re of [/^- Цель и формируемый навык:/u,/^- Последующие темы \/ связанные дисциплины:/u,/^- Физическое приложение:/u])assert(field(re).length>0,id+" empty "+re);
    }else assert(ts.length===0,id+" pending has numbered topics; clarify status");
    return {id,title,section:m[1],level:m[2],status,topics:ts.length,prerequisites:deps,external:field(/^- Дополнительные обязательные компетенции(?: \(ID ожидаются\))?:/u,false)};
  });
}

function graphStats(chapters,bridges){
  const g=new Map();
  for(const c of chapters){assert(!g.has(c.id),"Duplicate "+c.id);g.set(c.id,[...c.prerequisites]);}
  for(const [id,deps] of Object.entries(bridges)){assert(g.has(id),"Unknown bridge source "+id);assert(Array.isArray(deps)&&new Set(deps).size===deps.length,"Invalid bridge "+id);g.set(id,[...new Set([...g.get(id),...deps])]);}
  const done=new Set(),active=new Set(),order=[];
  function visit(id){assert(g.has(id),"Missing prerequisite "+id);assert(!active.has(id),"Cycle at "+id);if(done.has(id))return;active.add(id);for(const d of g.get(id))visit(d);active.delete(id);done.add(id);order.push(id);}
  for(const id of g.keys())visit(id);
  return {vertices:g.size,edges:[...g.values()].reduce((n,a)=>n+a.length,0),detailed:chapters.filter(c=>c.status==="outline_detailed").length,pending:chapters.filter(c=>c.status==="outline_pending").length,topics:chapters.reduce((n,c)=>n+c.topics,0),order};
}

function buildRegistry(roadmap,files,bridges,graphStatus="preliminary_until_P04"){
  assert(["preliminary_until_P04","p04_baseline_pending_approval"].includes(graphStatus),"Unknown graph status");
  const plan=planFromRoadmap(roadmap),disciplines=[],chapters=[];
  for(const p of plan){
    const f=files[p.code],records=f?parseOutline(p.code,f.content):[];
    if(f){assert(/^[a-f0-9]{40}$/.test(f.sha),"Invalid blob SHA "+p.code);assert(records.length===p.count,"Slot count mismatch "+p.code);assert(records.every((c,i)=>c.id===p.code+"-"+String(i+1).padStart(2,"0")),"Missing/duplicate/out-of-order ID "+p.code);}
    const detailed=records.filter(c=>c.status==="outline_detailed").length;
    disciplines.push({...p,source:f?`docs/curriculum/${p.code}.md`:null,blob:f?f.sha:null,detailed,pending:records.length-detailed,not_outlined:p.count-records.length});
    chapters.push(...records);
  }
  for(const code of Object.keys(files))assert(plan.some(p=>p.code===code),"Unknown outline "+code);
  const stats=graphStats(chapters,bridges);
  if(graphStatus==="p04_baseline_pending_approval")assert(stats.vertices===436&&stats.detailed===436&&stats.pending===0,"P04 requires all chapters detailed");
  return {schema:1,graph_status:graphStatus,edge_direction:"chapter_to_prerequisite",planned_slots:436,stats:{vertices:stats.vertices,edges:stats.edges,detailed:stats.detailed,pending:stats.pending,not_outlined:436-stats.vertices,topics:stats.topics},disciplines,chapter_fields:["id","title","section","level","status","topics","prerequisites","external"],chapters:chapters.map(c=>[c.id,c.title,c.section,c.level,c.status,c.topics,c.prerequisites,c.external]),candidate_bridges:bridges};
}

function encodeRegistry(r){
  return "{\n"+Object.entries(r).map(([k,v])=>`  ${JSON.stringify(k)}: ${Array.isArray(v)&&["chapters","disciplines"].includes(k)?"[\n"+v.map(x=>"    "+JSON.stringify(x)).join(",\n")+"\n  ]":JSON.stringify(v)}`).join(",\n")+"\n}\n";
}

function checkRegistry(r,stored){assert(JSON.stringify(r)===JSON.stringify(stored),"Stale or changed registry; regenerate with --write and review diff");}

function selfTest(roadmap,files,bridges,graphStatus="preliminary_until_P04"){
  const tests=[];function run(name,fn){fn();tests.push(name);}function rejects(fn,pattern){let err;try{fn();}catch(e){err=String(e);}assert(err&&pattern.test(err),"Expected error "+pattern+"; got "+err);}
  const r=buildRegistry(roadmap,files,bridges,graphStatus);const cs=r.chapters.map(row=>Object.fromEntries(r.chapter_fields.map((k,i)=>[k,row[i]])));
  run("roundtrip",()=>checkRegistry(r,JSON.parse(encodeRegistry(r))));
  run("study order",()=>{const o=graphStats(cs,bridges).order;assert(o.indexOf("ODE-08")<o.indexOf("LA-22")&&o.indexOf("LA-22")<o.indexOf("ODE-09"),"Wrong study order");});
  run("duplicate vertex",()=>rejects(()=>graphStats([...cs,cs[0]],bridges),/Duplicate/));
  run("missing prerequisite",()=>rejects(()=>graphStats(cs.map((c,i)=>i?c:{...c,prerequisites:["ZZ-99"]}),bridges),/Missing/));
  run("self loop",()=>rejects(()=>graphStats(cs.map((c,i)=>i?c:{...c,prerequisites:[c.id]}),bridges),/Cycle/));
  run("two-vertex cycle",()=>rejects(()=>graphStats(cs.map((c,i)=>i>1?c:{...c,prerequisites:[cs[1-i].id]}),bridges),/Cycle/));
  run("missing bridge endpoint",()=>rejects(()=>graphStats(cs,{...bridges,"FND-01":["ZZ-99"]}),/Missing/));
  run("missing field",()=>{const f={...files,FND:{...files.FND,content:files.FND.content.replace(/^- Цель и формируемый навык:.*$/mu,"")}};rejects(()=>buildRegistry(roadmap,f,bridges,graphStatus),/invalid field/);});
  run("missing slot",()=>{const f={...files,FND:{...files.FND,content:files.FND.content.replace(/^### FND-01 —.*$/mu,"### Missing heading")}};rejects(()=>buildRegistry(roadmap,f,bridges,graphStatus),/Slot count/);});
  run("pending fixture",()=>{const c=parseOutline("TOP","### TOP-01 — Пример\n- Раздел: TOP-A. Уровень: II. Статус: planned / outline_pending.\n- Предварительные обязательные главы: FND-01.\n- Граница содержания: пример.\n");assert(c.length===1&&c[0].status==="outline_pending"&&c[0].topics===0,"Pending parse");});
  run("deterministic registry",()=>checkRegistry(r,buildRegistry(roadmap,files,bridges,graphStatus)));
  run("stale registry",()=>rejects(()=>checkRegistry(r,{...r,stats:{...r.stats,edges:r.stats.edges+1}}),/Stale/));
  run("changed source fingerprint",()=>{const f={...files,FND:{...files.FND,sha:"0".repeat(40)}};rejects(()=>checkRegistry(buildRegistry(roadmap,f,bridges,graphStatus),r),/Stale/);});
  return {registry:r,tests};
}

const root=fileURLToPath(new URL("../",import.meta.url));
function read(p){return readFileSync(join(root,p),"utf8");}
function gitBlob(buf){return createHash("sha1").update("blob "+buf.length+"\0").update(buf).digest("hex");}
function main(){
  const mode=process.argv[2]||"--check";
  assert(["--check","--write","--self-test"].includes(mode)&&process.argv.length<=3,"Usage: node scripts/validate_curriculum.mjs [--check|--write|--self-test]");
  const roadmap=read("ROADMAP.md");
  const files={};
  for(const name of readdirSync(join(root,"docs/curriculum"))){
    if(!/^[A-Z]{2,4}\.md$/.test(name))continue;
    const buf=readFileSync(join(root,"docs/curriculum",name));
    files[name.slice(0,-3)]={content:buf.toString("utf8"),sha:gitBlob(buf)};
  }
  const bridgeDoc=JSON.parse(read("docs/curriculum/bridges.json"));
  assert(bridgeDoc.schema===1&&bridgeDoc.direction==="chapter_to_prerequisite","Invalid bridge metadata");
  const bridges=bridgeDoc.edges,graphStatus=bridgeDoc.graph_status||"preliminary_until_P04";
  if(graphStatus==="p04_baseline_pending_approval")assert(bridgeDoc.status==="mandatory_p04_baseline_pending_approval","P04 bridge status mismatch");
  const r=buildRegistry(roadmap,files,bridges,graphStatus);
  const path=join(root,"docs/curriculum/registry.json");
  if(mode==="--write"){writeFileSync(path+".tmp",encodeRegistry(r));renameSync(path+".tmp",path);}
  else checkRegistry(r,JSON.parse(read("docs/curriculum/registry.json")));
  if(mode==="--self-test")console.log("Self-tests:",selfTest(roadmap,files,bridges,graphStatus).tests.join(", "));
  console.log(JSON.stringify(r.stats));
  console.log("Structural validation OK; no mathematical acceptance implied.");
}
try{main();}catch(e){console.error(e.message);process.exitCode=1;}
