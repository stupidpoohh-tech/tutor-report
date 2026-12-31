const get=id=>document.getElementById(id),cards=[...document.querySelectorAll('article')],jump=[...get('jump').children],key='english.note.u01.';
let current=0;
function memory(k,v){
 try{if(v===undefined)return localStorage.getItem(key+k);localStorage.setItem(key+k,v)}
 catch{get('save').textContent='이 브라우저에서는 답과 복습 표시가 저장되지 않습니다.'}
}
function show(i,words=false,move=true){
 current=i;
 get('practice').hidden=words;
 get('words').hidden=!words;
 get('study').setAttribute('aria-pressed',!words);
 get('vocab').setAttribute('aria-pressed',words);
 cards.forEach((c,j)=>{c.hidden=j!==i;jump[j].setAttribute('aria-pressed',i===j)});
 if(move)document.querySelector('nav').scrollIntoView();
}
function progress(){
 let n=0;
 cards.forEach((c,i)=>{const done=c.querySelector('input').checked;jump[i].classList.toggle('done',done);if(done)n++});
 get('count').textContent='복습 완료 '+n+' / 10';
}
cards.forEach((c,i)=>{
 const a=c.querySelector('textarea'),b=c.querySelector('input');
 a.value=memory('a'+i)||'';
 b.checked=memory('b'+i)==='true';
 a.oninput=()=>memory('a'+i,a.value);
 b.onchange=()=>{memory('b'+i,b.checked);progress()};
 jump[i].onclick=()=>show(i);
 c.querySelector('button').onclick=()=>show(Math.max(0,i-1));
 c.querySelector('.next').onclick=()=>i===9?show(i,true):show(i+1);
});
get('study').onclick=()=>show(current);
get('vocab').onclick=()=>show(current,true);
const defs=[...document.querySelectorAll('#words details')];
function sync(){get('all').textContent=defs.every(d=>d.open)?'뜻 모두 가리기':'뜻 모두 보기'}
defs.forEach(d=>d.ontoggle=sync);
get('all').onclick=()=>{const open=!defs.every(d=>d.open);defs.forEach(d=>d.open=open);sync()};
progress();show(0,false,false);