const enc=new TextEncoder();
const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const fail=(message,status=400)=>json({error:message},status);
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
async function sign(secret,message){let key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,enc.encode(message)))}
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
async function roleOf(request,env){let cookie=request.headers.get('Cookie')?.match(/(?:^|;\s*)tr_session=([^;]+)/)?.[1];if(!cookie)return null;let [role,expiry,nonce,sig,...extra]=cookie.split('.');if(extra.length||!['admin','viewer'].includes(role)||!/^\d+$/.test(expiry)||Number(expiry)<=Math.floor(Date.now()/1000)||!nonce||!sig)return null;return equal(sig,await sign(env.SESSION_SECRET,[role,expiry,nonce].join('.')))?role:null}
const cookie=(value,age)=>'tr_session='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age;
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const str=(x,max)=>typeof x==='string'&&x.length<=max;
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export async function onRequest({request,env}){
 try{
 if(!env.DB||!env.SESSION_SECRET||env.SESSION_SECRET.length<32||!env.ADMIN_PASSWORD||env.ADMIN_PASSWORD.length<12||!env.VIEWER_CODE||env.VIEWER_CODE.length<12||env.ADMIN_PASSWORD===env.VIEWER_CODE)return fail('서비스 연결 설정이 완료되지 않았습니다.',503);
 const db=env.DB, url=new URL(request.url),role=await roleOf(request,env);
 if(request.method==='GET'){
 const action=url.searchParams.get('action');
 if(action==='session')return json({role,student:role?(env.STUDENT_NAME||'학생'):null});
 if(action!=='data')return fail('지원하지 않는 요청입니다.',404);
 if(!role)return fail('접근 인증이 필요합니다.',401);
 const [types,sessions,results]=await db.batch([db.prepare('SELECT id,name,default_total,sort_order,active FROM exam_types ORDER BY sort_order,id'),db.prepare('SELECT id,date,note FROM study_sessions ORDER BY date DESC'),db.prepare('SELECT session_id,type_id,correct,total,label FROM exam_results')]);
 return json({types:types.results,sessions:sessions.results,results:results.results});
 }
 if(request.method!=='POST')return fail('지원하지 않는 요청입니다.',405);
 if(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return fail('허용되지 않는 요청입니다.',403);
 let raw=await request.text();if(raw.length>50000)return fail('입력 용량이 너무 큽니다.',413);let p;try{p=JSON.parse(raw)}catch{return fail('잘못된 입력입니다.')}
 if(!p||typeof p!=='object')return fail('잘못된 입력입니다.');
 if(p.action==='login'){
 if(!['admin','viewer'].includes(p.role)||!str(p.code,512))return fail('인증 정보를 확인해 주세요.');
 const window=Math.floor(Date.now()/900000),ip=request.headers.get('CF-Connecting-IP')||'unknown',key=await sign(env.SESSION_SECRET,'rate:'+ip);
 await db.prepare('DELETE FROM login_attempts WHERE bucket < ?').bind(window-1).run();
 const attempt=await db.prepare('INSERT INTO login_attempts(key,bucket,attempts) VALUES(?,?,1) ON CONFLICT(key,bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts').bind(key,window).first();
 if(attempt.attempts>10)return fail('인증 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.',429);
 let expected=p.role==='admin'?env.ADMIN_PASSWORD:env.VIEWER_CODE;
 if(!equal(await sign(env.SESSION_SECRET,p.code),await sign(env.SESSION_SECRET,expected)))return fail('접근코드 또는 비밀번호가 올바르지 않습니다.',401);
 const age=p.role==='admin'?43200:2592000,expiry=Math.floor(Date.now()/1000)+age,token=[p.role,expiry,crypto.randomUUID()].join('.');
 return json({ok:true},200,{'Set-Cookie':cookie(token+'.'+await sign(env.SESSION_SECRET,token),age)});
 }
 if(p.action==='logout')return json({ok:true},200,{'Set-Cookie':cookie('',0)});
 if(role!=='admin')return fail('관리자 권한이 필요합니다.',403);
 if(p.action==='type'){
 if(!str(p.name,40)||!p.name.trim()||!int(p.default_total,1,10000)||!int(p.sort_order,0,10000)||!int(p.active,0,1)||!(p.id===null||int(p.id,1,2147483647)))return fail('시험 종류 입력값을 확인해 주세요.');
 let name=p.name.trim(),dup=await db.prepare('SELECT id FROM exam_types WHERE name=? AND id<>?').bind(name,p.id??-1).first();if(dup)return fail('같은 이름의 시험이 이미 있습니다.',409);
 if(p.id===null)await db.prepare('INSERT INTO exam_types(name,default_total,sort_order,active) VALUES(?,?,?,?)').bind(name,p.default_total,p.sort_order,p.active).run();
 else {let r=await db.prepare('UPDATE exam_types SET name=?,default_total=?,sort_order=?,active=? WHERE id=?').bind(name,p.default_total,p.sort_order,p.active,p.id).run();if(!r.meta.changes)return fail('시험 종류를 찾을 수 없습니다.',404)}
 return json({ok:true});
 }
 if(p.action==='delete'){
 if(!int(p.id,1,2147483647))return fail('잘못된 기록입니다.');
 await db.batch([db.prepare('DELETE FROM exam_results WHERE session_id=?').bind(p.id),db.prepare('DELETE FROM study_sessions WHERE id=?').bind(p.id)]);return json({ok:true});
 }
 if(p.action==='save'){
 if(!(p.id===null||int(p.id,1,2147483647))||!validDate(p.date)||p.date>today()||!str(p.note,2000)||!Array.isArray(p.results)||!p.results.length||p.results.length>100)return fail('학습 기록 입력값을 확인해 주세요.');
 let seen=new Set();for(let r of p.results){if(!r||!int(r.type_id,1,2147483647)||seen.has(r.type_id)||!int(r.total,1,10000)||!int(r.correct,0,r.total)||!str(r.label,100))return fail('시험 결과 입력값을 확인해 주세요.');seen.add(r.type_id)}
 const types=(await db.prepare('SELECT id,active FROM exam_types').all()).results;let existing=p.id?(await db.prepare('SELECT type_id FROM exam_results WHERE session_id=?').bind(p.id).all()).results:[];if(p.results.some(r=>!types.some(t=>t.id===r.type_id&&(t.active||existing.some(x=>x.type_id===t.id)))))return fail('사용할 수 없는 시험 종류입니다.');
 if(p.id&&!await db.prepare('SELECT id FROM study_sessions WHERE id=?').bind(p.id).first())return fail('기록을 찾을 수 없습니다.',404);
 let dup=await db.prepare('SELECT id FROM study_sessions WHERE date=? AND id<>?').bind(p.date,p.id??-1).first();if(dup)return fail('해당 날짜의 기록이 이미 있습니다. 기존 기록을 수정해 주세요.',409);
 let statements=p.id?[db.prepare('UPDATE study_sessions SET date=?,note=? WHERE id=?').bind(p.date,p.note,p.id),db.prepare('DELETE FROM exam_results WHERE session_id=?').bind(p.id)]:[db.prepare('INSERT INTO study_sessions(date,note) VALUES(?,?)').bind(p.date,p.note)];
 for(let r of p.results)statements.push(db.prepare('INSERT INTO exam_results(session_id,type_id,correct,total,label) VALUES((SELECT id FROM study_sessions WHERE date=?),?,?,?,?)').bind(p.date,r.type_id,r.correct,r.total,r.label));
 await db.batch(statements);return json({ok:true});
 }
 return fail('지원하지 않는 요청입니다.',404);
 }catch(e){console.error('Tutor report request failed',e?.message);return fail('요청을 처리하지 못했습니다. 데이터베이스 설정을 확인하거나 다시 시도해 주세요.',500)}
}