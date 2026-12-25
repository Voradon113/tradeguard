import {build} from "esbuild";
import {execFileSync} from "node:child_process";
import {mkdirSync,existsSync,writeFileSync,readFileSync,copyFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL(".",import.meta.url)));
const vendor={
  "whale-options":"205f18975264f32703211317c55b416374a5e2c8",
  "trade-relay":"3e431aea4cfdacf9c9454067a647e155945e541d"
};
for(const [name,commit] of Object.entries(vendor)){
  const dir="vendor/"+name;
  const git=(...args)=>execFileSync("git",args,{encoding:"utf8"}).trim();
  if(!existsSync(dir)){
    git("clone","--no-checkout","https://github.com/LuxAlgo/"+name+".git",dir);
    git("-C",dir,"checkout","--detach",commit);
  }
  if(git("-C",dir,"rev-parse","HEAD")!==commit || git("-C",dir,"status","--porcelain")) throw Error("Check pinned source "+name);
}
const outdir="../labs";
mkdirSync(outdir,{recursive:true});
const modules=["simulation","broker","relay","whale","vela"];
const {metafile}=await build({
  entryPoints:modules.map(name=>name+".js"),outdir,format:"esm",target:"es2022",
  platform:"browser",bundle:true,minify:true,metafile:true,legalComments:"inline",
  alias:{crypto:"./csv-hash.js"},banner:{js:"/*! TradeGuard · bundled browser build with LuxAlgo components. See licenses.txt for attribution and licenses. */"}
});
const read=path=>readFileSync(path,"utf8");
let notices=["TradeGuard | bundled software licenses and notices",
 "LuxAlgo components are third-party open source libraries. These browser builds are bundled and minified by TradeGuard. This independent site is not a LuxAlgo product.",
 "Vela™ — https://velacharts.dev",read("node_modules/@luxalgo/vela/NOTICE"),
 "Market Trackers data via https://github.com/LuxAlgo/market-trackers-data (CC0); original source links are included in the viewer.",
 "Broker SDK uses a browser SHA-256 adapter for file identifiers. Trade Relay includes parsing and risk checks only. Whale Options includes the scoring engine."];
for(const [name,sha] of Object.entries(vendor)){
  notices.push("https://github.com/LuxAlgo/"+name+"/tree/"+sha,read("vendor/"+name+"/LICENSE"));
}
const packages=new Set();
for(const path of Object.keys(metafile.inputs)){
  if(!path.startsWith("node_modules/"))continue;
  let dir=path.slice(0,path.lastIndexOf("/"));
  while(dir.includes("/")&&!existsSync(dir+"/LICENSE")&&!existsSync(dir+"/LICENSE.md")&&!existsSync(dir+"/LICENSE.txt"))dir=dir.slice(0,dir.lastIndexOf("/"));
  if(!dir.includes("/"))throw Error("License missing: "+path);
  packages.add(dir);
}
for(const dir of [...packages].sort()){
  const file=["LICENSE","LICENSE.md","LICENSE.txt"].find(n=>existsSync(dir+"/"+n));
  const {name,version}=JSON.parse(read(dir+"/package.json"));
  notices.push(name+"@"+version,read(dir+"/"+file));
}
writeFileSync(outdir+"/licenses.txt",notices.join("\n\n"));
console.log("Built",Object.keys(metafile.outputs),"included",packages.size,"license notices");
