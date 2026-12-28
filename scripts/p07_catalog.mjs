export function assert(ok,message){if(!ok)throw new Error(message);}
export function normalizeBase(s="/"){assert(/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(s),"Invalid base");return s;}
export function buildCatalog(reg,routes,blob,base="/"){
 base=normalizeBase(base);
 assert(reg.schema===1&&reg.graph_status==="p04_baseline_pending_approval"&&reg.chapters.length===436&&reg.disciplines.length===25,"Unexpected registry");
 assert(routes.source_registry_blob===blob,"Stale route index");
 const rows=new Map(),groups=new Map();
 for(const d of reg.disciplines){assert(!groups.has(d.code),"Duplicate discipline");groups.set(d.code,{code:d.code,title:d.name,chapters:[],count:d.count});}
 for(const r of reg.chapters){
  const [id,title,section,level,status,topics,deps,external]=r;
  assert(/^[A-Z]{2,4}-\d{2}$/.test(id)&&!rows.has(id)&&typeof title==="string"&&title.length&&status==="outline_detailed"&&["I","II","III","IV","V"].includes(level)&&Number.isInteger(topics)&&topics>0,"Invalid chapter "+id);
  const group=groups.get(id.split("-")[0]);assert(group,"Unknown discipline "+id);
  assert(Array.isArray(deps)&&deps.length===new Set(deps).size,"Duplicate prerequisites "+id);
  const prerequisites=[...new Set([...deps,...(reg.candidate_bridges[id]||[])])];
  const row={id,title,section,level,topics,external,prerequisites,slug:"math/"+id.toLowerCase(),url:base+"math/"+id.toLowerCase()+"/",status:"planned",prototype:id==="TEN-12"};
  rows.set(id,row);group.chapters.push(row);
 }
 for(const [id,ds] of Object.entries(reg.candidate_bridges)){assert(rows.has(id)&&Array.isArray(ds),"Invalid bridge");}
 const active=new Set(),done=new Set();
 function visit(id){assert(rows.has(id),"Unknown prerequisite "+id);assert(!active.has(id),"Cycle "+id);if(done.has(id))return;active.add(id);rows.get(id).prerequisites.forEach(visit);active.delete(id);done.add(id);}
 rows.forEach(r=>visit(r.id));
 for(const d of groups.values())assert(d.chapters.length===d.count,"Discipline count "+d.code);
 const edges=[...rows.values()].reduce((s,r)=>s+r.prerequisites.length,0);
 assert(edges===reg.stats.edges&&edges===1542&&[...rows.values()].reduce((s,r)=>s+r.topics,0)===6556,"Count mismatch");
 const routeIds=new Set();
 const routeList=routes.routes.map(r=>{assert(!routeIds.has(r.id)&&r.order.length===r.chapters,"Route metadata");routeIds.add(r.id);const seen=new Set();for(const id of r.order){assert(rows.has(id)&&!seen.has(id)&&rows.get(id).prerequisites.every(p=>seen.has(p)),"Invalid route order "+r.id);seen.add(id);}
 const closure=new Set();function add(id){assert(rows.has(id),"Unknown route target");if(closure.has(id))return;closure.add(id);rows.get(id).prerequisites.forEach(add);}r.targets.forEach(add);assert(closure.size===seen.size&&[...closure].every(id=>seen.has(id)),"Route closure mismatch");
 return {id:r.id,name:r.name,chapters:r.chapters,order:r.order};});
 assert(routeList.length===12,"Route count");
 return {schemaVersion:1,registryBlob:blob,base,stats:{planned:436,accepted:0,topics:6556,edges,disciplines:25},disciplines:[...groups.values()],chapters:[...rows.values()],routes:routeList};
}
const marker="<!-- P07 GENERATED: do not edit; source registry -->";
const mdxMarker="{/* P07 GENERATED: do not edit; source registry */}";
function esc(s){return String(s).replace(/[&<>{}]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","{":"&#123;","}":"&#125;"}[c])).replace(/[\\\[\]_*]/g,"\\$&").replace(/\r?\n/g," ");}
function front(title,mdx=false){return "---\ntitle: "+JSON.stringify(title)+"\n---\n\n"+(mdx?"":marker+"\n\n");}
function link(row){return "["+esc(row.id+" — "+row.title)+"]("+row.url+")";}
export function makePages(c){
 const pages=new Map(),byId=new Map(c.chapters.map(r=>[r.id,r]));
 const put=(p,s)=>{assert(!pages.has(p),"Duplicate page "+p);pages.set(p,s);};
 put("index.md",front("Landau Math Lab 7.0")+"Математическая подготовка к теоретической физике.\n\n**436 запланированных глав · 25 учебных блоков · 12 маршрутов.**\n\nПока это модульная оболочка P07, а не готовый курс. Принятых глав: 0.\n\n[Учебная программа]("+c.base+"math/)\n\n[Маршруты]("+c.base+"routes/)\n\n[Исторический эталон TEN-12]("+c.base+"math/ten-12/)\n");
 put("math/index.md",front("Учебная программа")+c.disciplines.map(d=>"## "+esc(d.title)+"\n\n"+d.chapters.map(r=>"- "+link(r)).join("\n")).join("\n\n")+"\n");
 for(const r of c.chapters)put(r.slug+".md",front(r.id+" — "+r.title)+"**Статус: запланировано. Уровень "+r.level+".**\n\nРаздел: "+esc(r.section)+". Пунктов программы: "+r.topics+".\n\n## Обязательные предпосылки\n\n"+(r.prerequisites.length?r.prerequisites.map(id=>"- "+link(byId.get(id))).join("\n"):"Нет обязательных глав.")+"\n\n## Учебные материалы\n\nТеория, задачи и лаборатории будут добавлены по дорожной карте. Эта страница не является реализованной или принятой главой.\n"+(r.prototype?"\n[Исторический автономный прототип]("+c.base+"legacy/ten-12.html). Прототип не принят по EXT-01; старый CAS и оценки имеют известные недостатки. Не использовать для подтверждения освоения.\n":""));
 put("routes.mdx",front("Учебные маршруты",true)+"import RoutePicker from '../../components/RoutePicker';\nimport routeCatalog from '../../generated/routes.json';\n\n"+mdxMarker+"\n\nМаршруты P04 включают обязательные предпосылки. Они не блокируют свободную навигацию.\n\n<RoutePicker client:visible routes={routeCatalog} />\n\n"+c.routes.map(r=>"## "+esc(r.name)+"\n\nГлав с предпосылками: "+r.chapters+".\n\n"+r.order.map(id=>"- "+link(byId.get(id))).join("\n")).join("\n\n")+"\n");
 put("status.md",front("Состояние платформы")+"P07 — оболочка, без учебного ядра. CAS, лаборатории, экзамены и прогресс будут реализованы отдельно. Phys Lab пока не создан.\n");
 put("smoke.mdx",front("Проверка компонентов",true)+"import Formula from '../../components/Formula.astro';\nimport IslandProbe from '../../components/IslandProbe';\n\n"+mdxMarker+"\n\nТехническая демонстрация, не учебная глава.\n\n<Formula tex={"+JSON.stringify("\\int_0^1 x^2\\,dx=\\frac13")+"} />\n\n<Formula tex={"+JSON.stringify(Array.from({length:24},(_,i)=>"x_{"+(i+1)+"}").join("+"))+"} />\n\n<IslandProbe client:visible />\n");
 assert(pages.size===441,"Page count");return pages;
}
export function selfTest(reg,routes,blob){
 const checks=[];function run(n,f){f();checks.push(n);}function reject(f){let ok=false;try{f();}catch{ok=true;}assert(ok,"Expected rejection");}
 const c=buildCatalog(reg,routes,blob),pages=makePages(c);
 run("436 planned chapter pages",()=>assert(c.chapters.every(r=>pages.has(r.slug+".md")&&r.status==="planned"),"Missing chapter"));
 run("unique URLs",()=>assert(new Set(c.chapters.map(r=>r.url)).size===436,"Duplicate URL"));
 run("25 disciplines",()=>assert(c.disciplines.length===25,"Groups"));
 run("1542 prerequisites",()=>assert(c.stats.edges===1542,"Edges"));
 run("12 route closures",()=>assert(c.routes.length===12,"Routes"));
 run("all local Markdown links",()=>{const urls=new Set([...pages.keys()].map(p=>"/"+p.replace(/\.(md|mdx)$/,"").replace(/(^|\/)index$/,"")+"/").map(s=>s.replace(/\/+/g,"/")));urls.add("/legacy/ten-12.html");for(const s of pages.values())for(const m of s.matchAll(/\]\((\/[^)\n]+)\)/g))assert(urls.has(m[1]),"Missing link "+m[1]);});
 run("no accepted content",()=>assert(c.stats.accepted===0&&c.chapters.every(r=>r.status==="planned"),"False acceptance"));
 run("prototype warning",()=>assert(pages.get("math/ten-12.md").includes("не принят"),"Prototype"));
 run("deterministic",()=>assert(JSON.stringify([...pages])===JSON.stringify([...makePages(buildCatalog(reg,routes,blob))]),"Nondeterministic"));
 run("base path",()=>assert(makePages(buildCatalog(reg,routes,blob,"/lab/")).get("index.md").includes("(/lab/math/)"),"Base"));
 run("invalid base",()=>reject(()=>buildCatalog(reg,routes,blob,"/../")));
 run("stale registry",()=>reject(()=>buildCatalog(reg,routes,"0".repeat(40))));
 run("duplicate id",()=>{const a=JSON.parse(JSON.stringify(reg));a.chapters[1]=a.chapters[0];reject(()=>buildCatalog(a,routes,blob));});
 run("missing prerequisite",()=>{const a=JSON.parse(JSON.stringify(reg));a.chapters[0][6].push("ZZ-99");reject(()=>buildCatalog(a,routes,blob));});
 run("cycle",()=>{const a=JSON.parse(JSON.stringify(reg));a.chapters[0][6].push(a.chapters[0][0]);reject(()=>buildCatalog(a,routes,blob));});
 run("incomplete route",()=>{const a=JSON.parse(JSON.stringify(routes));a.routes[0].order.pop();a.routes[0].chapters--;reject(()=>buildCatalog(reg,a,blob));});
 run("lazy islands",()=>assert(pages.get("routes.mdx").includes("client:visible")&&pages.get("smoke.mdx").includes("client:visible"),"Hydration"));
 run("MDX marker after imports",()=>{for(const p of ["routes.mdx","smoke.mdx"]){const s=pages.get(p);assert(s.includes(mdxMarker)&&!s.includes(marker)&&s.indexOf("import ")<s.indexOf(mdxMarker),"Invalid MDX marker");}});
 run("all base-prefixed links",()=>{const b=makePages(buildCatalog(reg,routes,blob,"/lab/"));for(const s of b.values())for(const m of s.matchAll(/\]\((\/[^)\n]+)\)/g))assert(m[1].startsWith("/lab/"),"Base link "+m[1]);});
 return checks;
}
