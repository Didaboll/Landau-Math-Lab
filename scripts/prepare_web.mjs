import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
import {buildCatalog,makePages,selfTest,assert} from "./p07_catalog.mjs";
const root=fileURLToPath(new URL("../",import.meta.url));
const mode=process.argv[2]||"--check";
assert(["--check","--write","--self-test"].includes(mode),"Usage: prepare_web.mjs --check|--write|--self-test");
const raw=readFileSync(join(root,"docs/curriculum/registry.json"));
const blob=createHash("sha1").update("blob "+raw.length+"\0").update(raw).digest("hex");
const reg=JSON.parse(raw),routes=JSON.parse(readFileSync(join(root,"docs/curriculum/P04-routes.json"),"utf8"));
const c=buildCatalog(reg,routes,blob,process.env.LANDAU_BASE||"/");
const pages=makePages(c);
if(mode==="--self-test")console.log(selfTest(reg,routes,blob).join("\n"));
if(mode==="--write"){
 const docs=join(root,"apps/web/src/content/docs");
 function verifyDir(dir,prefix=""){if(!existsSync(dir))return;for(const e of readdirSync(dir,{withFileTypes:true})){const p=prefix+e.name;assert(!e.isSymbolicLink(),"Unexpected symlink "+p);if(e.isDirectory())verifyDir(join(dir,e.name),p+"/");else if(e.isFile()&&/\.(md|mdx)$/.test(p))assert(pages.has(p),"Unexpected authored or stale page: "+p);}}
 verifyDir(docs);
 for(const [p,s] of pages){const dest=join(docs,p);if(existsSync(dest))assert((p.endsWith(".mdx")?readFileSync(dest,"utf8").includes("{/* P07 GENERATED: do not edit; source registry */}"):readFileSync(dest,"utf8").includes("<!-- P07 GENERATED: do not edit; source registry -->")),"Refusing to overwrite authored page "+p);}
 for(const [p,s] of pages){const dest=join(docs,p);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,s);}
 const gen=join(root,"apps/web/src/generated");mkdirSync(gen,{recursive:true});
 writeFileSync(join(gen,"sidebar.json"),JSON.stringify([{label:"Обзор",items:[{slug:"math",label:"Программа"},{slug:"routes",label:"Маршруты"},{slug:"status",label:"Состояние"},{slug:"smoke",label:"Проверка компонентов"}]},...c.disciplines.map(d=>({label:d.title,collapsed:true,items:d.chapters.map(r=>({slug:r.slug,label:r.id+" — "+r.title}))}))],null,2));
 writeFileSync(join(gen,"routes.json"),JSON.stringify(c.routes.map(r=>({...r,links:r.order.map(id=>({id,url:c.chapters.find(q=>q.id===id).url}))})),null,2));
 const publicDir=join(root,"apps/web/public/legacy");mkdirSync(publicDir,{recursive:true});copyFileSync(join(root,"releases/landau_math_lab_7_chapter.html"),join(publicDir,"ten-12.html"));
 for(const name of ["THIRD_PARTY_NOTICES.md","THIRD_PARTY_LICENSES.txt"]){copyFileSync(join(root,name),join(root,"apps/web/public",name));}
}
console.log(JSON.stringify({...c.stats,routes:c.routes.length,generatedPages:pages.size,mode}));
