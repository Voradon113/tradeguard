// Optional, offline-to-the-site adapter. Only the TopstepX SDK receives the credentials.
import {connect} from "@luxalgo/broker-sdk";
import {writeFile} from "node:fs/promises";
import {homedir} from "node:os";
import {join} from "node:path";
const {TOPSTEP_USER:userName,TOPSTEP_KEY:apiKey}=process.env;
if(!userName || !apiKey) {
  console.error("Set TOPSTEP_USER and TOPSTEP_KEY in this shell only. Do not put them in a web page or repository.");
  process.exitCode=1;
} else {
  try{
    const sdk=connect({broker:"topstep",credentials:{userName,apiKey}});
    const snapshot=await sdk.fetchSnapshot();
    const accounts=snapshot.accounts.map(({trades})=>({trades:trades.map(({symbol,side,price,quantity,fee,executedAt})=>
      ({symbol,side,price,quantity,fee,executedAt}))}));
    const target=join(homedir(),"tradeguard-"+Date.now()+".json");
    await writeFile(target,JSON.stringify({accounts}),{flag:"wx",mode:0o600});
    console.log("Saved only fills (accounts in SDK order) to",target);
  } catch {
    console.error("Snapshot failed. Check API access, network and output folder.");
    process.exitCode=1;
  }
}
