
const select = s => document.querySelector(s);
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const spark = '<span class="spark">'+icon('star')+'</span>';
const stage = select('#stage');
const quickbooks={at:'QuickBooks',mark:'<b class="qb">qb</b>'};
const trail=[
  {...quickbooks, did:['Billed Atlas Market $11,040'], more:'Invoice #1937: 48 cases at $230.00.'},
  {at:'Payment advice', mark:icon('file'), did:['Atlas Market paid $9,200'], more:'$11,040 − $9,200 = <strong>$1,840 short</strong>.'},
  {at:'Retailer portal', mark:icon('portal'), did:['Dispute filled in, not sent','Dispute sent'], more:'Reason: short payment. Attached: invoice and payment advice.'},
  {at:'Buyer', mark:icon('phone'), did:['','Called and emailed, waiting','“We’ll pay the $1,840 on Friday.”'], more:'Asked what caused the $1,840 and when it will be paid.'},
  {...quickbooks, did:['','','Reply saved. Checking for payment Friday.'], more:'Mozart follows up again if the money doesn’t arrive.'}
];
// How many rows show, which one is still open, and the one thing to press.
const phases=[
  {title:'Mozart found $1,840 missing', shows:3, open:2, press:'Approve dispute', note:'Nothing is sent until you approve.'},
  {title:'Dispute sent', shows:4, open:3, press:'See the reply', note:'Mozart follows up until there’s an answer.'},
  {title:'Atlas Market will pay Friday', shows:5, open:-1, press:'Start over', note:'You approved once. Mozart did the rest.'}
];
function show(phase, initial=false){
  const {title,shows,open,press,note}=phases[phase];
  stage.innerHTML='<h3>'+title+'</h3><ol class="trail">'+trail.slice(0,shows).map(({at,mark,did,more},i)=>
    '<li'+(i===open?' class="open"':'')+'><button aria-expanded="false"><i>'+mark+'</i><span><small>'+at+'</small><strong>'+did[Math.min(phase,did.length-1)]+'</strong></span>'+
    '<em>'+(i===open?'':icon('tick'))+'</em></button><p hidden>'+more+'</p></li>').join('')+
    '</ol><div class="trail-foot"><button class="btn lime" data-next="'+(phase+1)%phases.length+'">'+press+'</button><p>'+note+'</p></div>';
  if(!initial) stage.focus({preventScroll:true});
}
stage.addEventListener('click', e=>{
  const next=e.target.closest('[data-next]'), line=e.target.closest('.trail button');
  if(next)return show(Number(next.dataset.next));
  if(!line)return;
  const more=line.nextElementSibling;
  more.hidden=!more.hidden;
  line.setAttribute('aria-expanded',!more.hidden);
});
show(0,true);
const row=(symbol,name,note,amount='')=>'<div class="sample-row"><span class="s-icon">'+icon(symbol)+'</span><div><strong>'+name+'</strong><small>'+note+'</small></div><b>'+amount+'</b></div>';
const sheet=(title,desc,rows,foot)=>'<div class="sheet"><h3>'+title+'</h3><p class="muted">'+desc+'</p>'+rows+'<div class="sheet-foot">'+spark+foot+'</div></div>';
const views={
  inbox:sheet('Inbox','Ready for your review',
    row('mail','Review short payment','Atlas Market · Invoice #1937','$1,840')+
    row('file','Check a billing difference','Harbor Logistics · 2 extra pallets','$320')+
    row('mail','Review a follow-up','Valley Foods · Credit overdue','$675'),
    'Ask Mozart which items are due today.'),
  processes:'<div class="flow">'+['Read the payment advice','Match the payment to the invoice','Ask for approval over $1,250','Ask about the balance and track the reply'].map((x,i)=>'<div class="step"><i>0'+(i+1)+'</i>'+x+'</div>').join('')+'<p class="line" style="justify-content:center">'+spark+' Ask Mozart to add a reminder.</p></div>',
  knowledge:sheet('Atlas Market','Retailer · Accounts payable',
    row('mail','Accounts payable','payments@atlas.example')+
    row('file','Payment questions','Include the invoice and payment advice.')+
    row('truck','Linked processes','Check a payment · Request a credit'),
    'Follow up after five business days.')
};
function tour(view){
  document.querySelectorAll('[data-tour]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.tour===view));
  select('#preview').innerHTML=views[view];
}
document.querySelectorAll('[data-tour]').forEach(el=>el.addEventListener('click',()=>tour(el.dataset.tour)));
tour('inbox');
const contact=select('#contact');
const channels=document.querySelectorAll('[data-channel]');
const cta=select('#demo-form button');
const wording={
  tel:{label:'US or Canadian phone number',hint:'Phone number',cta:'Call me',busy:'Calling…',
    step:'phone',
    notice:'By choosing “Call me”, you agree to one automated, recorded AI call. Our team may follow up.',
    contact:'We’ve already called this number for a demo. Try again another day, or try email.',
    off:'Demo calls are paused right now. Try email, or book a demo.',
    unknown:'We couldn’t confirm the call. If your phone doesn’t ring in the next minute, try email.'},
  email:{label:'Email address',hint:'Email address',cta:'Email me',busy:'Sending…',
    step:'mail',
    notice:'One demo email. Our team may follow up.',
    contact:'We’ve already emailed this address a demo. Check your inbox or spam folder.',
    off:'Demo emails are paused right now. Please book a demo instead.',
    unknown:'We couldn’t confirm the email. Check your inbox in a minute before trying again.'}
};
const visitorLimit='You’ve reached today’s limit for demos. Try again tomorrow, or book a demo.';
function notice(text,problem=false){
  select('#notice').textContent=text;
  select('#notice').classList.toggle('problem',problem);
}
function pick(channel) {
  const phone=channel==='tel', words=wording[channel];
  channels.forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.channel===channel));
  contact.value='';
  contact.type=channel;
  contact.maxLength=phone?26:254;
  contact.setCustomValidity('');
  contact.setAttribute('aria-label',words.label);
  contact.placeholder=words.hint;
  select('#cta').textContent=words.cta;
  select('#step').setAttribute('href','#'+words.step);
  notice(words.notice);
}
channels.forEach(btn=>btn.addEventListener('click',()=>{if(!cta.disabled)pick(btn.dataset.channel)}));
let watching=0;
function panel(id){
  if(id!=='result')watching++;
  ['try','interactive','result'].forEach(name=>{select('#'+name).hidden=id!==name});
  if(id==='interactive'){ contact.value='';select('#recipient').textContent='';show(0) }
  if(id==='result')select('#result').focus({preventScroll:true});
  if(id==='try'){
    select('#recipient').textContent='';
    pick(contact.type);
    select('[aria-pressed=true][data-channel]').focus({preventScroll:true});
  }
  if(select('.example').getBoundingClientRect().top<0)select('.example').scrollIntoView({block:'start'});
}
document.querySelectorAll('[data-home]').forEach(b=>b.addEventListener('click',()=>panel('try')));
for(const id of ['inspect','open-claim'])select('#'+id).addEventListener('click',()=>panel('interactive'));
contact.addEventListener('input',()=>{contact.setCustomValidity('');notice(wording[contact.type].notice)});
const stages={
  ringing:['Calling you now','Pick up the call from <strong>(646) 914-9341</strong>. Mozart will ask why Atlas Market paid $1,840 less than the invoice, and when the balance is coming.'],
  talking:['You’re on with Mozart','You’re the buyer at Atlas Market. Make up a reason for the $1,840 and a date you’ll pay the rest.'],
  done:['Thanks for taking the call','In a real case, Mozart saves the answer with the invoice and checks for the payment on the date you gave.'],
  missed:['We couldn’t reach you','The call didn’t connect. You can go back and try once more, or try email.'],
  lost:['Your call is on its way','Pick up the call from <strong>(646) 914-9341</strong>.']
};
function callStage(stage){
  const [title,body]=stages[stage];
  if(select('#response-title').textContent===title)return;
  select('#response-title').textContent=title;
  select('#body-copy').innerHTML='<p>'+body+'</p>';
}
async function watchCall(id){
  const mine=++watching;
  let misses=0;
  for(let i=0;i<200;i++){
    await new Promise(r=>setTimeout(r,3000));
    if(mine!==watching)return;
    let stage;
    try{
      const response=await fetch('/api/demo?id='+encodeURIComponent(id));
      if(response.ok)stage=(await response.json()).stage;
    }catch{}
    if(mine!==watching)return;
    if(stages[stage]){misses=0;callStage(stage)}
    else if(++misses===5)return callStage('lost');
    if(stage==='done'||stage==='missed')return;
  }
}
select('#demo-form').addEventListener('submit',async e=>{
  e.preventDefault();
  if(cta.disabled)return;
  const channel=contact.type, phone=channel==='tel', words=wording[channel];
  const value=contact.value.trim();
  const digits=value.replace(/\D/g,'').replace(/^1/,'');
  const invalid=()=>{
    contact.setCustomValidity(phone?'Enter a 10-digit US or Canadian phone number.':'Enter a valid email address.');
    contact.reportValidity();
  };
  if(phone&&(!/^[+]?[0-9() .-]+$/.test(value)||!/^[2-9][0-9]{2}[2-9][0-9]{6}$/.test(digits)||/^(.11|900|.{3}(.11|976))/.test(digits)))return invalid();
  cta.disabled=contact.readOnly=true;
  select('#cta').textContent=words.busy;
  let error='unknown', id;
  try{
    const response=await fetch('/api/demo',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({channel:phone?'phone':'email',contact:value,website:select('#website').value})});
    const answer=await response.json();
    error=answer.error;
    id=answer.id;
  }catch{}
  cta.disabled=contact.readOnly=false;
  select('#cta').textContent=words.cta;
  if(select('#try').hidden)return;
  if(error==='invalid')return invalid();
  if(!id)return notice(error==='visitor'?visitorLimit:words[error==='full'?'off':error]||words.unknown,true);
  select('#recipient').textContent=phone?'To ••• '+digits.slice(-4):'To '+value[0]+'•••@'+value.split('@').pop();
  if(phone)callStage('ringing');
  else{
    select('#response-title').textContent='Check your inbox';
    select('#body-copy').innerHTML='<p><strong>Mozart demo: $1,840 short payment on invoice #1937</strong></p><p>We received $9,200 against invoice #1937 for $11,040. Could you explain the $1,840 difference and confirm when you’ll pay the balance?</p>';
  }
  contact.value='';
  panel('result');
  if(phone)watchCall(id);
});
