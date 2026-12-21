// Dev-server only: no browser or public access to LAND_CONTROL_TOKEN.
export function landIntelligenceProxy() {
  return {name: 'land-property-intelligence-local', configureServer(server) {
    server.middlewares.use('/api/land-property-intelligence', async (req,res) => {
      const send = (status,data) => {res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
      const addr = req.socket.remoteAddress;
      const host = req.headers.host || '';
      if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(addr) ||
          !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) ||
          (req.headers.origin && req.headers.origin !== 'http://'+host && req.headers.origin !== 'https://'+host) ||
          (req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site'])))
        return send(403,{error:'localhost_only'});
      if (req.method !== 'GET') return send(405,{error:'read_only'});
      if (!process.env.LAND_CONTROL_TOKEN) return send(503,{error:'LAND_CONTROL_TOKEN_not_configured_on_local_server'});
      const p = new URL(req.url || '/', 'http://localhost').searchParams;
      const kind=p.get('kind')||'listing', transaction_type=p.get('transaction_type')||'sale', locality=p.get('locality')||undefined;
      const rawBudget=p.get('budget_max'), budget_max=rawBudget?Number(rawBudget):undefined;
      if (!['listing','requirement'].includes(kind)||!['sale','rent'].includes(transaction_type)||(locality&&locality.length>100)||(rawBudget&&(!Number.isFinite(budget_max)||budget_max<=0))) return send(400,{error:'invalid_filters'});
      try {
        const upstream=await fetch('https://uljisxqyhbhbedlurvie.supabase.co/functions/v1/land-control-mcp',{
          method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.LAND_CONTROL_TOKEN},
          body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'land.search_property_observations',arguments:{kind,transaction_type,locality,budget_max,limit:100}}}),
          signal:AbortSignal.timeout(20000)
        });
        if (!upstream.ok) return send(502,{error:'land_mcp_unavailable'});
        const body=await upstream.json(), result=body.result?.structuredContent;
        if (body.error||body.result?.isError||result?.version!=='PROPERTY_INTELLIGENCE_V1'||!Array.isArray(result.records)) return send(502,{error:'land_intelligence_unavailable'});
        return send(200,result);
      } catch {return send(502,{error:'land_mcp_unavailable'});}
    });
  }};
}
