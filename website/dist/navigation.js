const toggle=document.querySelector('.mobile-menu');
function menu(value){document.querySelector('nav').classList.toggle('menu',value);toggle.setAttribute('aria-expanded',value)}
document.addEventListener('click',e=>menu(toggle.contains(e.target)&&toggle.getAttribute('aria-expanded')==='false'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){menu(false);toggle.focus()}});

