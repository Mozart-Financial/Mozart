
const select = s => document.querySelector(s);
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const spark = '<span class="spark">'+icon('star')+'</span>';
const stage = select('#stage');
const back = '<button class="back" data-do="review">'+icon('back')+' Back to review</button>';
const action = (to, label) => '<button class="btn lime" data-do="'+to+'">'+label+icon('arrow')+'</button>';
const ask = '<button class="ask" data-do="amount">'+spark+' Ask Mozart</button>';
const questions = {
  amount:['How did you get $1,840?', 'Invoice #1937 was for $11,040. The payment advice shows $9,200 paid. That leaves <strong>$1,840</strong> unexplained.'],
  approval:['Why ask me?', 'Your team reviews payment requests over $1,250. This one is $1,840, so I need your approval to contact Atlas Market.'],
  next:['When will you follow up?', 'If Atlas Market hasn’t replied after five business days, I’ll prepare a reminder for you to review.']
};
const documents = {
  invoice:['Invoice #1937', 'Valley Foods', 'Cases shipped', '48', 'Price per case', '$230.00', 'Invoice total', '$11,040.00'],
  receipt:['Payment advice', 'Atlas Market', 'Invoice total', '$11,040.00', 'Payment received', '$9,200.00', 'Short payment', '$1,840.00']
};
function show(page, initial=false){
  let content;
  const closed=page==='record', sent=page==='sent';
  const phase=closed?4:sent?2:1;
  if (page in documents) {
    const [title,company,a,b,c,d,e,f]=documents[page];
    content=back+'<h3>'+title+'</h3><p class="muted">'+company+' · Invoice #1937</p>'+
    '<div class="receipt"><div class="split">'+a+'<span>'+b+'</span></div><div class="split">'+c+'<span>'+d+'</span></div><strong class="split">'+e+'<span>'+f+'</span></strong></div>'+
    '<div class="demofoot">'+ask+'<button data-do="'+(page==='invoice'?'receipt':'invoice')+'" class="soft">'+icon('file')+(page==='invoice'?'Payment advice':'Invoice')+'</button></div>';
  } else if (page in questions) {
    const [q,a]=questions[page];
    content=back+'<h3 class="line">'+spark+' Ask Mozart</h3><div class="questions">'+Object.entries(questions).map(([k,v])=>'<button aria-pressed="'+(page===k)+'" class="soft" data-do="'+k+'">'+v[0]+'</button>').join('')+'</div><p class="reply" style="margin-top:0">'+a+'</p>';
  } else {
    content='<div class="split"><span class="ref">Invoice #1937</span>'+
    (closed?'<span class="badge ok">Payment promised</span>':sent?'<span class="badge wait">Awaiting reply</span>':'<span class="badge">Needs approval</span>')+'</div>'+
    '<h3>'+(closed?'Atlas confirmed the balance':sent?'Request sent to Atlas Market':'Short payment of $1,840')+'</h3>'+
    '<div class="line org">'+icon('mail')+' Atlas Market'+(closed?' · Day 3':sent?' · Day 1':'')+'</div>';
    if (sent) {
      content+='<p class="reason">I asked Atlas Market what caused the <strong>$1,840 difference</strong> and when to expect the balance. I’ll match their reply to the invoice.</p><p class="reply">If there’s no answer in five business days, I’ll draft a follow-up for you to review.</p><div class="demofoot"><button class="back" data-do="review">Start over</button>'+action('record','See their reply')+'</div>';
    } else if (closed) {
      content+='<p class="reply">“We missed one line on invoice #1937. We’ll include the remaining $1,840 in Friday’s payment.”</p><p class="reason">I saved the reply with the invoice. I’ll check for the payment on Friday before closing this item.</p><div class="demofoot"><span class="muted">Sample complete</span>'+action('review','Try again')+'</div>';
    } else {
      content+='<p class="reason">Atlas Market paid <strong>$9,200</strong> on an $11,040 invoice. I’ve drafted a request for the reason and the payment date for the balance.</p>'+
      '<div class="evidence"><button data-do="invoice">'+icon('file')+' Invoice #1937</button><button data-do="receipt">'+icon('file')+' Payment advice</button></div>'+
      '<div class="demofoot">'+ask+action('sent','Approve &amp; send')+'</div>';
    }
  }
  stage.innerHTML=content;
  select('.progress').innerHTML=['Prepare','Approve','Follow up','Record'].map((label,i)=>'<span class="'+(i<phase?'done':i===phase?'active':'')+'"'+(i===phase?' aria-current="step"':'')+'><b>'+(i<phase?icon('tick'):i+1)+'</b>'+label+'</span>').join('<i></i>');
  if(!initial) stage.focus({preventScroll:true});
}
stage.addEventListener('click', e=>{const btn=e.target.closest('[data-do]');if(btn)show(btn.dataset.do)});
show('review',true);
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
  tel:{label:'Phone number',hint:'US or Canadian phone number',cta:'Call me',busy:'Calling…',
    step:'<strong>Calls the buyer</strong> to ask why, once you approve.',
    intro:'<strong>Try step 2.</strong> You play the buyer, and Mozart calls you.',
    notice:'By choosing “Call me”, you agree to one automated AI call to this number now. It’s recorded and transcribed.',
    contact:'We’ve already called this number for a demo. Try again another day, or try email.',
    off:'Demo calls are paused right now. Try email, or book a demo.',
    unknown:'We couldn’t confirm the call. If your phone doesn’t ring in the next minute, try email.'},
  email:{label:'Email address',hint:'Your email address',cta:'Email me',busy:'Sending…',
    step:'<strong>Emails the buyer</strong> to ask why, once you approve.',
    intro:'<strong>Try step 2.</strong> You play the buyer, and Mozart emails you.',
    notice:'One demo email, sent once. No mailing list.',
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
  select('#step').innerHTML=words.step;
  select('#intro').innerHTML=words.intro;
  notice(words.notice);
}
channels.forEach(btn=>btn.addEventListener('click',()=>{if(!cta.disabled)pick(btn.dataset.channel)}));
let watching=0;
function panel(id){
  if(id!=='result')watching++;
  ['try','interactive','result'].forEach(name=>{select('#'+name).hidden=id!==name});
  if(id==='interactive'){ contact.value='';select('#recipient').textContent='';show('review') }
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
