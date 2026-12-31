if(document.getElementById('hide')){
const get=id=>document.getElementById(id),cards=[...document.querySelectorAll('article')],key='english.note.u01.';
let current=0;
function memory(k,v){
 try{if(v===undefined)return localStorage.getItem(key+k);localStorage.setItem(key+k,v)}
 catch{get('save').textContent='이 브라우저에서는 답과 복습 표시가 저장되지 않습니다.'}
}

function progress(){get('count').textContent='복습 완료 '+cards.filter(c=>c.querySelector('input').checked).length+' / 10'}
cards.forEach((c,i)=>{
 const a=c.querySelector('textarea'),b=c.querySelector('input');
 a.value=memory('a'+i)||'';
 b.checked=memory('b'+i)==='true';
 a.oninput=()=>memory('a'+i,a.value);
 b.onchange=()=>{memory('b'+i,b.checked);progress()};
 const quiz=c.querySelector('.quiz'),out=quiz.querySelector('output'),buttons=quiz.querySelectorAll('button');
 buttons.forEach(btn=>btn.onclick=()=>{
 const ok=btn.dataset.right==='true';
 buttons.forEach(x=>{x.setAttribute('aria-pressed',x===btn);x.classList.toggle('miss',x===btn&&!ok)});
 out.textContent=(ok?'정답입니다. ':'다시 생각해 보세요. ')+quiz.dataset.hint;
 out.classList.toggle('miss',!ok);
 });
});
let hidden=false;
get('hide').onclick=()=>{
 hidden=!hidden;
 get('hide').textContent=hidden?'해석 보기':'해석 가리기';
 cards.forEach(c=>{
 c.querySelector('.compare').hidden=hidden;
 if(hidden){
 c.querySelector('.extra').open=false;
 c.querySelector('output').textContent='';
 c.querySelectorAll('.quiz button').forEach(b=>{b.classList.remove('miss');b.setAttribute('aria-pressed',false)});
 }
 });
};
const defs=[...document.querySelectorAll('#words details')];
function sync(){get('all').textContent=defs.every(d=>d.open)?'뜻 모두 가리기':'뜻 모두 보기'}
defs.forEach(d=>d.ontoggle=sync);
get('all').onclick=()=>{const open=!defs.every(d=>d.open);defs.forEach(d=>d.open=open);sync()};

progress();
}
document.querySelectorAll('.cut').forEach(button=>{
 button.onclick=()=>{
  const block=button.closest('.analysis');
  const on=block.classList.toggle('short');
  button.setAttribute('aria-pressed',String(on));
  button.textContent=on?'원문 복원':'수식어 지우기';
 }
});
const printNote=document.getElementById('printNote');
if(printNote)printNote.onclick=()=>window.print();
