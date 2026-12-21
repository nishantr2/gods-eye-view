const $ = id => document.getElementById(id);
const money = n => n == null ? 'Unknown' : new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
function add(parent, tag, text, cls) {
  const node = document.createElement(tag); node.textContent=text;
  if(cls) node.className=cls;
  parent.append(node); return node;
}
function render(rows) {
  const parent=$('broker-results');parent.replaceChildren();
  for(const r of rows) {
    const card=add(parent,'article','','property-card');
    add(card,'div',r.verification==='unverified_broker_claim'?'UNVERIFIED BROKER CLAIM':'UNVERIFIED','eyebrow');
    add(card,'h2',String(r.locality||'Unknown locality'));
    add(card,'p',r.kind+' · '+r.transaction_type,'location');
    const metrics=add(card,'div','','metrics');
    for(const [label,value] of [
      [r.kind==='requirement'?'Stated budget':'Asking price',money(r.asking_or_budget_inr)],
      ['BHK',r.bhk??'Unknown'],
      ['Stated area',r.stated_area_sqft==null?'Unknown':(r.stated_area_sqft*0.09290304).toFixed(1)+' m²'],
      ['Price basis',r.transaction_type==='rent'?'Monthly rent':'Total sale'],
      ['Source date',r.sent_at?new Date(r.sent_at).toLocaleDateString('en-IN'):'Unknown']]){
        const m=add(metrics,'div','');add(m,'span',label);add(m,'strong',String(value));
    }
    add(card,'p','Source reference: '+String(r.source_id||'Unknown')+' · digest '+String(r.message_digest||'').slice(0,12),'notes');
    add(card,'p','Verify source, identity, title and location before opening a property mission.','notes');
  }
}
let current;
$('broker-tx').addEventListener('change',()=>{$('broker-budget').value=$('broker-tx').value==='sale'?'5000000':'';});
$('broker-filters').addEventListener('submit',async e=>{
  e.preventDefault();current?.abort();const controller=new AbortController(); current=controller;
  const query=new URLSearchParams({kind:$('broker-kind').value,transaction_type:$('broker-tx').value});
  if($('broker-locality').value.trim())query.set('locality',$('broker-locality').value.trim());
  if($('broker-budget').value)query.set('budget_max',$('broker-budget').value);
  $('broker-status').textContent='Fetching broker observations…';render([]);
  try {const response=await fetch('/api/land-property-intelligence?'+query,{signal:controller.signal});const data=await response.json();
    if(!response.ok||!Array.isArray(data.records))throw Error(data.error||'unavailable');
    if(current!==controller)return;
    render(data.records);$('broker-status').textContent=data.records.length?data.records.length+' unique unverified claims (up to 100; newest first).':'No matching staged claims. Import an authorised export or adjust the filters.';
  } catch(error){if(current===controller&&!controller.signal.aborted)$('broker-status').textContent='Unavailable: '+error.message;}
});
