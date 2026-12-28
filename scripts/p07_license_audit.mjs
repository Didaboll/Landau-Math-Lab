// Read-only audit of public dependencies. Registry lookup is audit-only, not a build dependency.
import {readFileSync,readdirSync,lstatSync,existsSync,writeFileSync,mkdirSync} from "node:fs";
import {join,resolve,relative,dirname} from "node:path";
import {createHash} from "node:crypto";
const root=process.cwd(),lockBytes=readFileSync("package-lock.json"),lock=JSON.parse(lockBytes),manifest=JSON.parse(readFileSync("third_party/p07-license-sources.json","utf8")),hash=b=>createHash("sha256").update(b).digest("hex");
if(hash(lockBytes)!==manifest.lockSha256)throw Error("License inventory needs review: changed lock");
const output=resolve("apps/web/dist");if(!existsSync(join(output,"index.html")))throw Error("Run actual build before audit");
const licensePattern=/^(licen[cs]e|notice|copying|copyright|ofl|third[-_ ]party[-_ ](?:licen[cs]es|notices))([._-].*)?$/i;
function files(dir,limit=8,depth=0){if(depth>limit)return [];return readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>{
 if(e.name==="node_modules"||e.name===".git"||e.isSymbolicLink())return [];
 const p=join(dir,e.name);if(e.isDirectory())return files(p,limit,depth+1);
 return e.isFile()?[p]:[];
});}
const entries=[],texts=new Map(),assets=[];
function retain(b,source){const sha=hash(b);if(!texts.has(sha))texts.set(sha,{source,text:b.toString("utf8")});return {source,sha256:sha};}
function gitBlob(b){return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");}
for(const s of manifest.sources){const path=join("third_party/licenses",s.file),b=readFileSync(path);if(gitBlob(b)!==s.gitBlob)throw Error("Source license blob mismatch "+path);retain(b,path+" | "+s.source);}
for(const [p,v] of Object.entries(lock.packages||{})){
 if(!p.includes("node_modules/")||v.link)continue;
 const dir=resolve(root,p);if(relative(root,dir).startsWith(".."))throw Error("Path outside workspace");
 if(!existsSync(join(dir,"package.json"))){if(v.optional)continue;throw Error("Missing installed "+p);}
 const pkg=JSON.parse(readFileSync(join(dir,"package.json"),"utf8"));if(pkg.version!==v.version)throw Error("Version mismatch "+p);
 const notices=[];
 for(const file of files(dir,5).filter(f=>{const parts=relative(dir,f).split(/[\\/]/);return parts.some(x=>licensePattern.test(x))&&!parts.some(x=>/^(test|tests|fixtures|examples|node_modules)$/i.test(x));})){
  const s=lstatSync(file);if(!s.isFile()||s.size>1024*1024)continue;
  const b=readFileSync(file);if(b.includes(0))continue;
  notices.push(retain(b,relative(root,file)));
 }
 const key=pkg.name+"@"+pkg.version;
 for(const f of manifest.fallbacks[key]||[]){const path=join("third_party/licenses",f);notices.push(retain(readFileSync(path),path));}
 entries.push({path:p,name:pkg.name,version:pkg.version,declaredLicense:pkg.license||v.license||null,notices,repository:pkg.repository||null});
}
entries.sort((a,b)=>a.path.localeCompare(b.path));
const missing=entries.filter(e=>!e.notices.length),unique=[...new Map(missing.map(e=>[e.name+"@"+e.version,e])).values()];
// First use the exact installed parent package in the same source family/version for native variants.
// Source packages must have their own notice and same version; do not infer licensing from a generic ancestor.
for(const e of missing){let parent=null;if(e.name.startsWith("@bruits/satteri-"))parent="satteri";
 if(e.name.startsWith("@astrojs/compiler-binding-"))parent="@astrojs/compiler-binding";
 if(e.name.startsWith("@rolldown/binding-"))parent="rolldown";
 if(!parent)continue;
 const owner=entries.find(x=>x.name===parent&&x.version===e.version&&x.notices.length&&x.declaredLicense===e.declaredLicense);
 if(owner){e.notices=owner.notices.map(n=>({...n,source:"same-release native binding "+owner.path+" | "+n.source}));e.resolution="same-release-parent";}
}
const rest=entries.filter(e=>!e.notices.length),metadata=[];
if(process.argv.includes("--registry-evidence")){
 const cache=new Map();
 for(const e of rest){
  const key=e.name+"@"+e.version;if(!cache.has(key)){
   const u="https://registry.npmjs.org/"+encodeURIComponent(e.name)+"/"+encodeURIComponent(e.version);
   try{const response=await fetch(u,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error("HTTP "+response.status);const m=await response.json();
    if(m.name!==e.name||m.version!==e.version||m.license!==e.declaredLicense)throw Error("metadata mismatch");
    cache.set(key,{name:m.name,version:m.version,license:m.license,gitHead:m.gitHead||null,repository:m.repository||null,source:u});
   }catch(err){cache.set(key,{name:e.name,version:e.version,error:String(err)});}
  }
  metadata.push({...cache.get(key),path:e.path});
 }
}
const legacy=readFileSync(manifest.legacy.path),legacyLicense=readFileSync(manifest.legacy.licensePath);
if(gitBlob(legacy)!==manifest.legacy.gitBlob||gitBlob(legacyLicense)!==manifest.legacy.licenseBlob)throw Error("Historical MathJax mismatch");
const legacyHtml=readFileSync("releases/landau_math_lab_7_chapter.html"),copy=readFileSync(join(output,"legacy/ten-12.html"));const inlineLegacy=Buffer.from(legacy.toString("utf8").replace(/<\/script/gi,"<\\/script"));if(!legacyHtml.equals(copy)||(!legacyHtml.includes(legacy)&&!legacyHtml.includes(inlineLegacy)))throw Error("Legacy payload mismatch");
retain(legacyLicense,manifest.legacy.licensePath+" | "+manifest.legacy.upstream);
mkdirSync(join(output,"legacy"),{recursive:true});writeFileSync(join(output,"legacy/MATHJAX-LICENSE.txt"),legacyLicense);
// Hash all generated non-HTML assets; match emitted font bytes to actual installed KaTeX files.
const fonts=files(join(root,"node_modules/katex"),6).filter(f=>/\.(woff2?|ttf|otf)$/i.test(f));
const fontMap=new Map(fonts.map(f=>[hash(readFileSync(f)),relative(root,f)]));
for(const file of files(output,12)){
 const p=relative(output,file).replaceAll("\\","/");
 if(!p.startsWith("pagefind/")&&!/\.(woff2?|ttf|otf|wasm|node|dll|so|dylib|exe|js|css)$/i.test(file))continue;
 const b=readFileSync(file),sha=hash(b);
 let origin=fontMap.get(sha)||null;
 if(/\.(node|dll|so|dylib|exe)$/i.test(p))throw Error("Unexpected native binary in web distribution "+p);
 assets.push({path:p,sha256:sha,bytes:b.length,origin,kind:/\.(woff2?|ttf|otf)$/i.test(p)?"font":p.startsWith("pagefind/")?"pagefind":"generated"});
}
// Bind the license declarations to the actual build, not a package-name guess.
const provDir=join(root,"apps/web/src/generated/p07-bundles");
if(!existsSync(provDir))throw Error("Missing client provenance");
const traces=files(provDir,1).filter(p=>p.endsWith(".json")).map(p=>JSON.parse(readFileSync(p,"utf8")));
const jsAssets=new Set(assets.filter(a=>a.path.startsWith("_astro/")&&a.path.endsWith(".js")).map(a=>a.path.split("/").pop()));
const clientTraces=traces.filter(t=>t.environment==="client"||t.chunks.some(c=>jsAssets.has(c.file.split("/").pop())));
if(!clientTraces.length||!jsAssets.size)throw Error("Missing client chunks");
const matched=new Set(clientTraces.flatMap(t=>t.chunks.map(c=>c.file.split("/").pop())).filter(f=>jsAssets.has(f)));
if([...jsAssets].some(f=>!matched.has(f)))throw Error("Untraced browser chunks "+[...jsAssets].filter(f=>!matched.has(f)).join(","));
const clientModules=[...new Set(clientTraces.flatMap(t=>t.chunks.flatMap(c=>c.modules)))];
const buildOnly=[];
for(const declaration of manifest.buildOnlyDeclarations||[]){
 const e=entries.find(x=>x.path===declaration.path&&x.name===declaration.name&&x.version===declaration.version);
 if(!e||e.declaredLicense!==declaration.license)throw Error("Build-only declaration no longer matches "+declaration.path);
 const marker="node_modules/"+e.name+"/";
 const hits=clientModules.filter(id=>id.includes(marker)||id.includes("/"+e.name+"@"+e.version+"/"));
 if(hits.length)throw Error("Build-only package in client bundle "+e.name);
 e.resolution=e.notices.length?"build-only-with-upstream-notice":"build-only-declaration-no-distributed-copy";
 e.declarationSource=declaration.source;
 buildOnly.push({path:e.path,name:e.name,version:e.version,license:e.declaredLicense,source:declaration.source,noticeCount:e.notices.length,clientMatches:0});
}
const unresolved=entries.filter(e=>!e.notices.length&&e.resolution!=="build-only-declaration-no-distributed-copy");
if(unresolved.length||entries.some(e=>!e.declaredLicense))throw Error("Unresolved notice/metadata "+JSON.stringify(unresolved.map(e=>e.path)));
const knownFonts=JSON.parse(readFileSync(manifest.fontEvidence,"utf8")),emittedFonts=assets.filter(a=>a.kind==="font");
if(knownFonts.length!==emittedFonts.length||emittedFonts.some(a=>!a.origin||!knownFonts.some(f=>f.sha256===a.sha256&&f.origin===a.origin&&f.names["0"]?.length&&f.names["13"]?.every(s=>s.includes("SIL Open Font License, Version 1.1")))))throw Error("Font inventory changed: re-audit");
const fontNotices=[...new Set(knownFonts.flatMap(f=>[...(f.names["0"]||[]),...(f.names["13"]||[]),...(f.names["14"]||[])]))].sort().join("\n\n");
retain(Buffer.from(fontNotices+"\n"),"Actual KaTeX 0.19.4 font metadata (OFL-1.1; reserved names preserved), "+manifest.fontEvidence);
const header="Third-party notices for Landau Math Lab 7.0 (P07).\nNo project license assigned. Includes installed build-only dependencies; node_modules is not a distributable product.\n";
const text=header+"\n"+entries.map(e=>e.name+"@"+e.version+" ["+(e.declaredLicense||"UNDECLARED")+"] "+(e.notices.map(n=>n.source+" "+n.sha256).join("; ")||(e.resolution==="build-only-declaration-no-distributed-copy"?"BUILD-ONLY; NO DISTRIBUTED COPY; declared license: "+e.declarationSource:"NOTICE REVIEW REQUIRED"))).join("\n")+"\n\n"+[...texts].map(([h,t])=>"----- "+h+" | "+t.source+" -----\n"+t.text).join("\n\n");
writeFileSync(join(output,"THIRD_PARTY_NOTICES.txt"),text);
const evidence={entries,assets,buildOnly,clientChunks:matched.size,clientModuleCount:clientModules.length,unresolved:unresolved.map(e=>e.path),missing:rest.map(e=>({path:e.path,name:e.name,version:e.version,license:e.declaredLicense,repository:e.repository})),registry:metadata,undeclared:entries.filter(e=>!e.declaredLicense).map(e=>e.path),uniqueTexts:texts.size,sha256:hash(Buffer.from(text)),legacy:{version:manifest.legacy.version,blob:manifest.legacy.gitBlob,licenseBlob:manifest.legacy.licenseBlob,embedded:true}};
writeFileSync(join(output,"npm-license-inventory.json"),JSON.stringify(evidence,null,2)+"\n");
console.log("P07_LICENSE_AUDIT "+JSON.stringify({entries:entries.length,uniqueTexts:texts.size,buildOnly,clientChunks:matched.size,clientModuleCount:clientModules.length,unresolved:evidence.unresolved,missing:evidence.missing,registry:metadata,undeclared:evidence.undeclared,assets:assets.length,fonts:assets.filter(a=>a.kind==="font"),pagefind:assets.filter(a=>a.kind==="pagefind").map(a=>a.path),legacy:evidence.legacy,sha256:evidence.sha256}));
