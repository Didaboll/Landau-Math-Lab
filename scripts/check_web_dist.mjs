// Run only after actual Astro build. Verifies generated output, not browser behaviour.
import {readFileSync,existsSync,statSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import {buildCatalog,makePages,assert} from "./p07_catalog.mjs";
const root=fileURLToPath(new URL("../",import.meta.url));
const raw=readFileSync(join(root,"docs/curriculum/registry.json"));
const blob=createHash("sha1").update("blob "+raw.length+"\0").update(raw).digest("hex");
const c=buildCatalog(JSON.parse(raw),JSON.parse(readFileSync(join(root,"docs/curriculum/P04-routes.json"),"utf8")),blob,process.env.LANDAU_BASE||"/");
const dist=join(root,"apps/web/dist");let n=0;
for(const p of makePages(c).keys()){
 const slug=p.replace(/\.(md|mdx)$/,"").replace(/(^|\/)index$/,"");
 const path=join(dist,slug,"index.html");assert(existsSync(path)&&statSync(path).isFile(),"Missing built route "+p);
 const html=readFileSync(path,"utf8");assert(/<html[\s>]/i.test(html)&&html.includes("</html>"),"Invalid document "+p);
 if(/^math\/[a-z]+-\d{2}\.md$/.test(p))assert(html.includes("Статус: запланировано."),"Missing planned status "+p);
 assert(!/<script\b[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\//i.test(html),"External script "+p);
 n++;
}
const legacy=readFileSync(join(dist,"legacy/ten-12.html")),source=readFileSync(join(root,"releases/landau_math_lab_7_chapter.html"));
assert(legacy.equals(source),"Legacy release changed");
for(const name of ["THIRD_PARTY_NOTICES.md","THIRD_PARTY_LICENSES.txt"])assert(readFileSync(join(dist,name)).equals(readFileSync(join(root,name))),"Missing or altered license notice: "+name);
const smoke=readFileSync(join(dist,"smoke/index.html"),"utf8");
assert(smoke.includes("katex")&&smoke.includes("astro-island"),"Missing formula/island markup");
console.log(JSON.stringify({builtPages:n,legacyPreserved:true,licensesPreserved:true,formulaAndIslandMarkup:true,scope:"static output only; browser tests required"}));
