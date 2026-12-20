const $=id=>document.getElementById(id);
let token=sessionStorage.getItem('studio-token'),current=null,previous='',repos=[];
const status=s=>$('status').textContent=s;
async function api(path,body,method){let r=await fetch('/api/'+path,{method:method||(body?'POST':'GET'),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});let d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d}
function run(fn){return async()=>{status('');try{await fn()}catch(e){status(e.message)}}}
function page(id){document.querySelectorAll('.page').forEach(x=>x.hidden=x.id!==id)}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>page(b.dataset.page));
function msg(role,content,container='messages'){let el=document.createElement('div');el.className='msg';el.textContent=role+': '+content;$(container).append(el);$(container).scrollTop=$(container).scrollHeight;return el}
function options(id,arr){let el=$(id);el.replaceChildren();for(let x of arr){let o=document.createElement('option');o.value=x;o.textContent=x;el.append(o)}}
async function start(){let me=await api('me');$('identity').textContent=me.email;$('auth').hidden=true;$('studio').hidden=false;$('logout').hidden=false;$('adminNav').hidden=!me.admin;$('ghstatus').textContent=me.github?'GitHub connected':'Not connected';options('model',me.models);page('chat')}
async function auth(mode){let d=await api('auth/'+mode,{email:$('email').value,password:$('password').value});$('password').value='';if(!d.token){status('Confirm your email, then log in.');return}token=d.token;sessionStorage.setItem('studio-token',token);await start()}
$('login').onclick=run(()=>auth('login'));$('register').onclick=run(()=>auth('register'));
$('logout').onclick=()=>{sessionStorage.removeItem('studio-token');location.href='/'};
if(token)start().catch(()=>{sessionStorage.removeItem('studio-token');token=null;status('Session expired. Log in again.')});
async function chat(text){if(!text.trim())return;$('send').disabled=true;msg('You',text);try{let d=await api('chat',{message:text,model:$('model').value,code:$('code').value});let el=msg('AI',d.answer);let b=document.createElement('button');b.textContent='Put response in editor';b.onclick=()=>{previous=$('code').value;let m=d.answer.match(/```[^\n]*\n([\s\S]*?)```/);$('code').value=m?m[1]:d.answer;page('editor')};el.append(b)}finally{$('send').disabled=false}}
$('send').onclick=run(async()=>{let s=$('prompt').value;$('prompt').value='';await chat(s)});
$('fix').onclick=run(()=>chat('Fix errors in the editor code and return corrected code.'));
$('explain').onclick=run(()=>chat('Explain the editor code in Sinhala.'));
$('connect').onclick=run(async()=>{let d=await api('github/start',{});location.href=d.url});
$('disconnect').onclick=run(async()=>{await api('github/disconnect',{});$('ghstatus').textContent='Disconnected';options('repo',[]);options('file',[]);current=null});
$('repos').onclick=run(async()=>{repos=await api('repos');options('repo',repos.map(r=>r.name));if(repos.length)$('branch').value=repos[0].branch});
$('repo').onchange=()=>{$('branch').value=repos.find(r=>r.name===$('repo').value)?.branch||'main'};
const query=()=>new URLSearchParams({repo:$('repo').value,branch:$('branch').value||'main'});
$('files').onclick=run(async()=>{let d=await api('files?'+query());options('file',d.files);if(d.truncated)status('File list truncated.')});
$('open').onclick=run(async()=>{let q=query();q.set('path',$('file').value);let d=await api('file?'+q);current={repo:q.get('repo'),branch:q.get('branch'),path:q.get('path'),sha:d.sha};previous=$('code').value;$('code').value=d.content;$('filepath').textContent=current.repo+' / '+current.branch+' / '+current.path;page('editor')});
$('save').onclick=run(async()=>{if(!current)throw Error('Open a GitHub file first.');if(!confirm('Commit this file to '+current.repo+' / '+current.branch+'?'))return;let d=await api('file',{...current,content:$('code').value,approved:true});current.sha=d.sha;status('Committed to GitHub.')});
$('copy').onclick=run(()=>navigator.clipboard.writeText($('code').value));
$('download').onclick=()=>{let u=URL.createObjectURL(new Blob([$('code').value],{type:'text/plain'}));let a=document.createElement('a');a.href=u;a.download=current?.path.split('/').pop()||'code.txt';a.click();URL.revokeObjectURL(u)};
$('preview').onclick=()=>{$('frame').hidden=false;$('frame').srcdoc=$('code').value};
$('undo').onclick=()=>{let v=$('code').value;$('code').value=previous;previous=v};
$('loadHistory').onclick=run(async()=>{$('historyList').replaceChildren();for(let m of (await api('history')).reverse())msg(m.role,m.content,'historyList')});
$('clearHistory').onclick=run(async()=>{if(confirm('Delete all chat history?')){await api('history',null,'DELETE');$('historyList').replaceChildren();$('messages').replaceChildren()}});
$('loadAdmin').onclick=run(async()=>{$('users').replaceChildren();for(let u of await api('admin')){let el=document.createElement('div');el.className='msg';el.textContent=u.email+' '+(u.blocked?'Blocked':'Active');let b=document.createElement('button');b.textContent=u.blocked?'Unblock':'Block';b.onclick=run(async()=>{await api('admin/block',{id:u.id,blocked:!u.blocked});$('loadAdmin').click()});el.append(b);$('users').append(el)}});
const enc=new TextEncoder(),dec=new TextDecoder(),b64=b=>btoa(Array.from(new Uint8Array(b),x=>String.fromCharCode(x)).join('')),bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function derive(s,salt){let k=await crypto.subtle.importKey('raw',enc.encode(s),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
$('encrypt').onclick=run(async()=>{let p=$('passphrase').value;if(p.length<8)throw Error('Use at least 8 characters');let salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await derive(p,salt),c=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode($('code').value));previous=$('code').value;$('code').value=JSON.stringify({v:1,salt:b64(salt),iv:b64(iv),data:b64(c)});$('passphrase').value='';page('editor')});
$('decrypt').onclick=run(async()=>{let p=$('passphrase').value,o=JSON.parse($('code').value);if(o.v!==1)throw Error('Invalid format');let k=await derive(p,bytes(o.salt)),v=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(o.iv)},k,bytes(o.data));previous=$('code').value;$('code').value=dec.decode(v);$('passphrase').value='';page('editor')});
if(new URLSearchParams(location.search).has('connected')){history.replaceState(null,'','/');status('GitHub connected.')}
