// Browser adapter for the one synchronous Node API used by the SDK's CSV parser.
import {sha256} from "@noble/hashes/sha2.js";
import {bytesToHex} from "@noble/hashes/utils.js";
export function createHash(name) {
  if(name!=="sha256") throw Error("Unknown digest");
  const hash=sha256.create();
  return {update(text){hash.update(new TextEncoder().encode(text));return this},
    digest(enc){if(enc!=="hex")throw Error("Unsupported encoding");return bytesToHex(hash.digest())}};
}
