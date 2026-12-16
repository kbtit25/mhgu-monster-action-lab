import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const context=vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('./refresh_peers.js',import.meta.url),'utf8'),context);
const row=(lmt,frames=3,boundary='left-script')=>({frames,boundary,lmt});
const a='chain:7:1',b='chain:7:2',c='chain:7:1>7:3',d='chain:7:4';
const groups=new Map([[a,[row([500])]], [b,[row([500])]], [c,[row([500,510])]], [d,[row([500],1)]]]);
const peers=new Map();
function check(expected){context.rebuildLmtPeers(groups,peers);assert.deepEqual([...peers.keys()],expected)}
check([a,b]);groups.get(a).push(row([501]));check([]);
groups.get(b).push(row([501]));check([a,b]);groups.get(b).push(row([501],900,'limit'));check([]);
groups.set(b,[row([65535])]);check([]);
