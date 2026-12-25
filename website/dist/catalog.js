const search = document.querySelector('#search');
const more = document.querySelector('#more');
const choices = document.querySelector('.catselect');
const buttons = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('.connector')];
const normal = text => text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const index = cards.map(card => normal(card.textContent));
let category = 'all';
let limit = 18;
function render(){
  const query = normal(search.value);
  let count = 0;
  cards.forEach((card,i) => {
    const match = (category==='all'||card.dataset.category===category) && index[i].includes(query);
    if(match) count++;
    card.hidden = !match || count>limit;
  });
  document.querySelector('#heading').textContent = query ? 'Search results' : choices.selectedOptions[0].dataset.name;
  document.querySelector('#count').textContent = count+' integration'+(count===1?'':'s');
  document.querySelector('#empty').hidden = count!==0;
  more.hidden = count<=limit;
  more.textContent = 'Show '+Math.min(18,Math.max(0,count-limit))+' more';
}
function filter(value){
  category=value;
  limit=18;
  choices.value=category;
  buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===category));
  render();
}
buttons.forEach(b=>b.addEventListener('click',()=>filter(b.dataset.filter)));
choices.addEventListener('change',()=>filter(choices.value));
more.addEventListener('click',()=>{const first=limit;limit+=18;render();const next=cards.filter(c=>!c.hidden)[first];if(next){next.tabIndex=-1;next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'})}});
search.addEventListener('input',()=>{limit=18;render()});
document.querySelector('#reset').addEventListener('click',()=>{search.value='';filter('all');search.focus()});
filter('all');
