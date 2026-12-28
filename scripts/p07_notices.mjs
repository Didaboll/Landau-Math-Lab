// Collect installed npm license files and a precise inventory. Does not grant project licensing.
import {readFileSync,readdirSync,statSync,existsSync,writeFileSync,mkdirSync} from "node:fs";
import {join,resolve,relative} from "node:path";
import {createHash} from "node:crypto";
const root=process.cwd(),lock=JSON.parse(readFileSync("package-lock.json","utf8")),hash=b=>createHash("sha256").update(b).digest("hex");
const entries=[],texts=new Map();
for(const [p,v] of Object.entries(lock.packages||{})){
  if(!p.includes("node_modules/")||v.link)continue;
  const dir=resolve(root,p);if(relative(root,dir).startsWith(".."))throw Error("Path outside workspace");
  const file=join(dir,"package.json");if(!existsSync(file)){if(v.optional)continue;throw Error("Missing installed package "+p);}
  const pkg=JSON.parse(readFileSync(file,"utf8"));if(pkg.version!==v.version)throw Error("Version mismatch "+p);
  const notices=[];
  for(const name of readdirSync(dir).filter(n=>/^(licen[cs]e|notice|copying|copyright)([._-].*)?$/i.test(n)).sort()){
    const src=join(dir,name),s=statSync(src);if(!s.isFile()||s.size>1024*1024)continue;
    const buf=readFileSync(src),sha=hash(buf);notices.push({name,sha256:sha});if(!texts.has(sha))texts.set(sha,buf.toString("utf8"));
  }
  entries.push({path:p,name:pkg.name,version:pkg.version,declaredLicense:pkg.license||v.license||null,notices});
}
entries.sort((a,b)=>a.path.localeCompare(b.path));
const output=resolve("apps/web/dist");mkdirSync(output,{recursive:true});
const header="Third-party npm dependency notices for the Landau Math Lab build environment.\nIncludes build-only and optional installed packages. Not a complete audit of bundled assets or legacy vendor files; no project license assigned.\n";
const text=header+"\n"+entries.map(e=>e.name+"@"+e.version+" ["+(e.declaredLicense||"UNDECLARED")+"] "+(e.notices.map(n=>n.name+":"+n.sha256).join(", ")||"NO TOP-LEVEL NOTICE FOUND")).join("\n")+"\n\n"+[...texts].map(([h,t])=>"----- "+h+" -----\n"+t).join("\n\n");
writeFileSync(join(output,"THIRD_PARTY_NOTICES.txt"),text);
writeFileSync(join(output,"npm-license-inventory.json"),JSON.stringify({entries},null,2)+"\n");
console.log(JSON.stringify({P07_NOTICES:entries.length,uniqueTexts:texts.size,sha256:hash(Buffer.from(text)),missingNotice:entries.filter(e=>!e.notices.length).map(e=>[e.name,e.version,e.declaredLicense]),undeclared:entries.filter(e=>!e.declaredLicense).map(e=>[e.name,e.version])}));
