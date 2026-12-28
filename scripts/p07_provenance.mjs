import {writeFileSync,mkdirSync} from "node:fs";
import {resolve,relative} from "node:path";
import {createHash} from "node:crypto";
export function p07Provenance(root,output){
 return {name:"landau-p07-client-provenance",apply:"build",
 generateBundle(options,bundle){
   const environment=this.environment?.name||"unknown";
   const chunks=Object.values(bundle).filter(x=>x.type==="chunk").map(x=>({file:x.fileName,modules:Object.keys(x.modules||{}).map(id=>id.replaceAll("\\","/").replaceAll(root.replaceAll("\\","/")+"/","")).sort()}));
   if(!chunks.length)return;
   mkdirSync(output,{recursive:true});
   const key=createHash("sha256").update(JSON.stringify([environment,options.dir||"",chunks.map(c=>c.file)])).digest("hex").slice(0,20);
   writeFileSync(resolve(output,key+".json"),JSON.stringify({environment,chunks},null,2)+"\n");
 }};
}
