// Public dependency lock evidence only; never emit npm config, tokens or local data.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const raw=readFileSync("package-lock.json","utf8");
const doc=JSON.parse(raw);
const astro=Object.entries(doc.packages||{}).filter(([p,v])=>/(^|\/)node_modules\/astro$/.test(p)&&!v.link);
if(astro.length!==1||astro[0][1].version!==doc.packages["apps/web"].dependencies.astro)throw Error("Multiple Astro installations: "+JSON.stringify(astro.map(([p,v])=>[p,v.version])));
console.log("P07_ASTRO_SINGLETON "+astro[0][1].version);
for(const [path,p] of Object.entries(doc.packages||{})){
  if(p.resolved&&/^https?:/.test(p.resolved)){
    const u=new URL(p.resolved);
    if(u.protocol!=="https:"||u.hostname!=="registry.npmjs.org"||u.username||u.password||u.search||u.hash)throw Error("Non-public registry dependency: "+path);
  }else if(p.resolved&&!p.link){throw Error("Non-registry resolution: "+path);}
}
const b=Buffer.from(raw),encoded=b.toString("base64"),sha=createHash("sha256").update(b).digest("hex");
console.log("P07_LOCK_SHA256 "+sha);
for(let i=0;i<encoded.length;i+=4096)console.log("P07_LOCK_CHUNK "+(i/4096)+" "+encoded.slice(i,i+4096));
console.log("P07_LOCK_END "+Math.ceil(encoded.length/4096));
