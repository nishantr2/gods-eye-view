import assert from 'node:assert/strict';
import {landIntelligenceProxy} from '../server/standalone/land-intelligence-proxy.js';
let handler, called=0;
landIntelligenceProxy().configureServer({middlewares:{use:(path,fn)=>{assert.equal(path,'/api/land-property-intelligence');handler=fn;}}});
process.env.LAND_CONTROL_TOKEN='synthetic-test-only';
globalThis.fetch=async (url,opts)=>{called++;const body=JSON.parse(opts.body);assert.equal(body.params.name,'land.search_property_observations');assert.equal(body.params.arguments.budget_max,5000000);return Response.json({result:{structuredContent:{version:'PROPERTY_INTELLIGENCE_V1',records:[]}}});};
async function run(opts={}) {let result;await handler({socket:{remoteAddress:'127.0.0.1'},headers:{host:'localhost:4173'},method:'GET',url:'/?budget_max=5000000',...opts},{writeHead:s=>{result={status:s}},end:t=>{result.data=JSON.parse(t)}});return result}
assert.equal((await run({socket:{remoteAddress:'192.168.1.1'}})).status,403);
assert.equal((await run({method:'POST'})).status,405);
assert.equal((await run({headers:{host:'attacker.example'}})).status,403);
assert.equal((await run({headers:{host:'localhost:4173',origin:'https://attacker.example'}})).status,403);
assert.equal((await run({url:'/?budget_max=-5'})).status,400);
assert.equal((await run()).status,200);assert.equal(called,1);
console.log('Proxy: 6 checks passed; only loopback, same-origin, read-only, bounded search reaches MCP.');
