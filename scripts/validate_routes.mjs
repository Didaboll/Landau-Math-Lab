// P04 route index: no dependencies beyond Node. From repository root:
// node scripts/validate_routes.mjs [--check|--write|--self-test]
// Run validate_curriculum.mjs --check first to validate the actual Markdown/registry.
import {readFileSync,writeFileSync,renameSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {join} from "node:path";

function assert(ok,msg){if(!ok)throw Error(msg);}
const LEVELS=["I","II","III","IV","V"];
const FIELDS=["id","title","section","level","status","topics","prerequisites","external"];
function graphIndex(reg){
  assert(reg.schema===1&&reg.graph_status==="p04_baseline_pending_approval"&&reg.edge_direction==="chapter_to_prerequisite","Unexpected registry metadata");
  assert(JSON.stringify(reg.chapter_fields)===JSON.stringify(FIELDS),"Unexpected registry fields");
  assert(reg.planned_slots===436&&reg.chapters.length===436&&reg.disciplines.length===25,"Chapter/discipline count");
  const rows=new Map(),g=new Map(),rev=new Map(),position=new Map(),degree=new Map();
  for(const [i,r] of reg.chapters.entries()){
    assert(r.length===FIELDS.length&&/^[A-Z]{2,4}-\d{2}$/.test(r[0])&&!rows.has(r[0]),"Invalid/duplicate chapter "+r[0]);
    assert(LEVELS.includes(r[3])&&r[4]==="outline_detailed"&&Number.isInteger(r[5])&&r[5]>0,"Invalid level/status/topics "+r[0]);
    assert(Array.isArray(r[6])&&new Set(r[6]).size===r[6].length,"Duplicate direct prerequisite "+r[0]);
    rows.set(r[0],r);position.set(r[0],i);g.set(r[0],[...r[6]]);rev.set(r[0],[]);
  }
  for(const [a,bs] of Object.entries(reg.candidate_bridges)){
    assert(g.has(a)&&Array.isArray(bs)&&new Set(bs).size===bs.length,"Invalid bridge "+a);
    g.set(a,[...new Set([...g.get(a),...bs])]);
  }
  for(const [a,bs] of g){
    degree.set(a,bs.length);
    for(const b of bs){assert(rows.has(b),"Missing prerequisite "+b);rev.get(b).push(a);}
  }
  const cmp=(a,b)=>LEVELS.indexOf(rows.get(a)[3])-LEVELS.indexOf(rows.get(b)[3])||position.get(a)-position.get(b);
  const ready=[...g.keys()].filter(a=>!degree.get(a)).sort(cmp),order=[];
  while(ready.length){const a=ready.shift();order.push(a);for(const b of rev.get(a)){degree.set(b,degree.get(b)-1);if(!degree.get(b)){ready.push(b);ready.sort(cmp);}}}
  assert(order.length===g.size,"Cycle in effective graph");
  const edges=[...g.values()].reduce((s,v)=>s+v.length,0);
  assert(reg.stats.vertices===g.size&&reg.stats.edges===edges&&reg.stats.detailed===g.size&&reg.stats.pending===0&&reg.stats.not_outlined===0&&reg.stats.topics===reg.chapters.reduce((s,r)=>s+r[5],0),"Registry counters disagree");
  const anc=new Map(),depth=new Map(),ceilings=[],declared=Object.fromEntries(LEVELS.map(x=>[x,0])),effective={...declared};let inversionEdges=0,raised=0;
  for(const id of order){
    const row=rows.get(id),parents=g.get(id),closure=new Set();for(const p of parents){closure.add(p);for(const a of anc.get(p))closure.add(a);}
    anc.set(id,closure);const d=1+Math.max(0,...parents.map(p=>depth.get(p)));depth.set(id,d);
    const own=LEVELS.indexOf(row[3]),entry=Math.max(-1,...[...closure].map(a=>LEVELS.indexOf(rows.get(a)[3]))),max=Math.max(own,entry);
    inversionEdges+=parents.filter(p=>LEVELS.indexOf(rows.get(p)[3])>own).length;if(max>own)raised++;
    declared[row[3]]++;effective[LEVELS[max]]++;
    ceilings.push([id,row[3],entry<0?null:LEVELS[entry],LEVELS[max],d,closure.size]);
  }
  return {rows,g,order,anc,depth,ceilings,stats:{vertices:g.size,edges,declared_levels:declared,effective_levels:effective,direct_higher_level_edges:inversionEdges,chapters_with_higher_transitive_ceiling:raised,longest_prerequisite_chain_vertices:Math.max(...depth.values())}};
}
function validateDecisions(reg,d,index){
  assert(d.schema===1&&d.status===reg.graph_status&&d.edge_direction===reg.edge_direction&&d.active_edges===index.stats.edges,"Decision metadata mismatch");
  const seen=new Set(),mandatory=new Set();
  for(const x of d.decisions){
    const a=x.chapter,b=x.reference,key=a+"|"+b;
    assert(index.rows.has(a)&&index.rows.has(b)&&a!==b&&!seen.has(key),"Invalid/duplicate decision "+key);seen.add(key);
    assert(typeof x.reason==="string"&&x.reason.trim(),"Missing decision reason "+key);
    const direct=index.g.get(a).includes(b),transitive=index.anc.get(a).has(b),cycle=index.anc.get(b).has(a);
    if(x.classification==="mandatory"){assert(direct,"Missing mandatory decision "+key);mandatory.add(key);}
    else if(x.classification==="transitive"){assert(transitive,"Missing transitive prerequisite "+key);}
    else if(x.classification==="rejected_cycle"){assert(!direct&&cycle,"Rejected-cycle decision inconsistent "+key);}
    else if(x.classification==="recommended_or_external"){assert(!direct&&!transitive,"Recommended edge is already effective "+key);}
    else throw Error("Unknown decision class "+x.classification);
    if(x.cycle_if_mandatory){
      const p=x.cycle_if_mandatory;assert(p.length>=3&&p[0]===a&&p[1]===b&&p[p.length-1]===a&&p.slice(1,-1).every((v,i)=>index.g.get(v).includes(p[i+2])),"Invalid cycle witness "+key);
    }
    if(x.existing_path){const p=x.existing_path;assert(p[0]===a&&p[p.length-1]===b&&p.slice(0,-1).every((v,i)=>index.g.get(v).includes(p[i+1])),"Invalid transitive witness "+key);}
  }
  for(const [a,bs] of Object.entries(reg.candidate_bridges))for(const b of bs)assert(mandatory.has(a+"|"+b),"Bridge without mandatory decision "+a+" "+b);
  assert(Array.isArray(d.proof_boundaries)&&d.proof_boundaries.every(x=>typeof x.owner==="string"&&x.owner&&typeof x.rule==="string"&&x.rule&&x.users.every(id=>index.rows.has(id))),"Invalid proof-boundary record");
}
function closureFor(targets,index){const set=new Set();for(const id of targets){assert(index.rows.has(id),"Unknown route target "+id);set.add(id);for(const a of index.anc.get(id))set.add(a);}return index.order.filter(x=>set.has(x));}
function validateRouteOrder(order,targets,index){
  assert(order.length===new Set(order).size,"Duplicate route chapter");const actual=new Set(order),expected=closureFor(targets,index);
  assert(expected.length===order.length&&expected.every(x=>actual.has(x)),"Route does not equal prerequisite closure");
  const seen=new Set();for(const id of order){assert(index.g.get(id).every(p=>seen.has(p)),"Prerequisite out of order "+id);seen.add(id);}
}
function buildRoutes(reg,d,c,sha){
  assert(/^[a-f0-9]{40}$/.test(sha),"Invalid source registry SHA");const index=graphIndex(reg);validateDecisions(reg,d,index);
  assert(c.schema===1&&Array.isArray(c.definitions)&&c.definitions.length>=3,"Route config");const names=new Set();
  const routes=c.definitions.map(x=>{
    assert(/^[a-z][a-z0-9_]*$/.test(x.id)&&!names.has(x.id)&&typeof x.name==="string"&&x.name&&typeof x.scope==="string"&&x.scope,"Invalid route definition");names.add(x.id);
    assert(x.all_chapters===true?!x.targets:Array.isArray(x.targets)&&x.targets.length>0&&new Set(x.targets).size===x.targets.length,"Invalid route targets "+x.id);
    const targets=x.all_chapters===true?[...index.rows.keys()]:x.targets;
    const order=closureFor(targets,index);validateRouteOrder(order,targets,index);
    const targetSet=new Set(targets);
    return {id:x.id,name:x.name,scope:x.scope,targets,chapters:order.length,prerequisite_only:order.filter(id=>!targetSet.has(id)).length,order};
  });
  assert(routes.some(x=>x.chapters===reg.planned_slots),"Missing full route");
  assert(c.diagnostic.default_mastery_threshold_percent===80&&c.diagnostic.threshold_adjustable===true,"Diagnostic policy mismatch");
  return {schema:1,graph_status:reg.graph_status,source_registry_blob:sha,stats:index.stats,level_fields:["id","declared_content_level","prerequisite_ceiling","effective_ceiling","longest_chain_vertices","transitive_prerequisites"],topological_order:index.order,chapter_levels:index.ceilings,routes};
}
function readyFor(route,verified,index){
  assert(verified instanceof Set&&[...verified].every(x=>index.rows.has(x)),"Unknown verified competency");
  const remaining=route.order.filter(id=>!verified.has(id));return {remaining,ready:remaining.filter(id=>index.g.get(id).every(p=>verified.has(p)))};
}
function checkStored(generated,stored){assert(JSON.stringify(generated)===JSON.stringify(stored),"Stale or changed route index");}
function selfTest(reg,d,c,sha,stored){
  const tests=[];function run(name,fn){fn();tests.push(name);}function rejects(fn,pattern){let err;try{fn();}catch(e){err=String(e);}assert(err&&pattern.test(err),"Expected "+pattern+" got "+err);}
  const index=graphIndex(reg),r=buildRoutes(reg,d,c,sha);
  run("published route roundtrip",()=>checkStored(r,stored));
  run("deterministic rebuild",()=>checkStored(r,buildRoutes(reg,d,c,sha)));
  run("full topological order",()=>validateRouteOrder(r.topological_order,[...index.rows.keys()],index));
  run("all route closures and order",()=>{for(const t of r.routes)validateRouteOrder(t.order,t.targets,index);});
  run("unknown route target",()=>rejects(()=>buildRoutes(reg,d,{...c,definitions:[{id:"bad",name:"bad",scope:"bad",targets:["ZZ-99"]},...c.definitions]},sha),/Unknown route target/));
  run("missing prerequisite",()=>rejects(()=>graphIndex({...reg,chapters:reg.chapters.map((x,i)=>i?x:[...x.slice(0,6),["ZZ-99"],x[7]])}),/Missing prerequisite/));
  run("cycle",()=>rejects(()=>graphIndex({...reg,chapters:reg.chapters.map((x,i)=>i?x:[...x.slice(0,6),[x[0]],x[7]])}),/Cycle/));
  run("duplicate vertex",()=>rejects(()=>graphIndex({...reg,chapters:reg.chapters.map((x,i)=>i===1?reg.chapters[0]:x)}),/duplicate chapter/));
  run("unknown level",()=>rejects(()=>graphIndex({...reg,chapters:reg.chapters.map((x,i)=>i?x:[...x.slice(0,3),"VI",...x.slice(4)])}),/Invalid level/));
  run("stale source blob",()=>rejects(()=>checkStored(r,{...stored,source_registry_blob:"0".repeat(40)}),/Stale/));
  run("incomplete closure",()=>{const t=r.routes[0];rejects(()=>validateRouteOrder(t.order.slice(1),t.targets,index),/closure/);});
  run("reversed route order",()=>{const t=r.routes[0];rejects(()=>validateRouteOrder([...t.order].reverse(),t.targets,index),/out of order/);});
  run("mandatory bridge decision omitted",()=>rejects(()=>validateDecisions(reg,{...d,decisions:d.decisions.filter(x=>!(x.chapter==="TEN-07"&&x.reference==="DG-04"))},index),/Bridge without/));
  run("decision cycle witness rejected",()=>{const changed={...d,decisions:d.decisions.map(x=>x.classification==="rejected_cycle"?{...x,cycle_if_mandatory:[x.chapter,x.reference,x.chapter]}:x)};rejects(()=>validateDecisions(reg,changed,index),/Invalid cycle witness/);});
  run("diagnostic no implicit credit",()=>{const t=r.routes[0],v=new Set([t.targets[t.targets.length-1]]),a=readyFor(t,v,index);assert(a.remaining.length===t.chapters-1&&a.ready.every(x=>index.g.get(x).every(p=>v.has(p))),"Diagnostic credited unverified ancestor");});
  run("diagnostic all verified",()=>{const t=r.routes[0],a=readyFor(t,new Set(t.order),index);assert(!a.remaining.length&&!a.ready.length,"All verified");});
  run("diagnostic unknown competency",()=>rejects(()=>readyFor(r.routes[0],new Set(["ZZ-99"]),index),/Unknown verified/));
  return tests;
}
function encodeRoutes(r){return "{\n"+Object.entries(r).map(([k,v])=>"  "+JSON.stringify(k)+": "+(Array.isArray(v)&&["chapter_levels","routes"].includes(k)?"[\n"+v.map(x=>"    "+JSON.stringify(x)).join(",\n")+"\n  ]":JSON.stringify(v))).join(",\n")+"\n}\n";}
const root=fileURLToPath(new URL("../",import.meta.url));
function read(path){return readFileSync(join(root,path),"utf8");}
function main(){
  const mode=process.argv[2]||"--check";assert(["--check","--write","--self-test"].includes(mode)&&process.argv.length<=3,"Usage: node scripts/validate_routes.mjs [--check|--write|--self-test]");
  const buf=readFileSync(join(root,"docs/curriculum/registry.json")),sha=createHash("sha1").update("blob "+buf.length+"\0").update(buf).digest("hex");
  const reg=JSON.parse(buf.toString("utf8")),d=JSON.parse(read("docs/curriculum/P04-decisions.json")),c=JSON.parse(read("docs/curriculum/P04-route-targets.json"));
  const r=buildRoutes(reg,d,c,sha),path=join(root,"docs/curriculum/P04-routes.json");
  if(mode==="--write"){writeFileSync(path+".tmp",encodeRoutes(r));renameSync(path+".tmp",path);}
  else {const stored=JSON.parse(readFileSync(path,"utf8"));checkStored(r,stored);if(mode==="--self-test")console.log("Self-tests:",selfTest(reg,d,c,sha,stored).join(", "));}
  console.log(JSON.stringify(r.stats));console.log("Route validation OK; no mathematical acceptance implied.");
}
try{main();}catch(e){console.error(e.message);process.exitCode=1;}
