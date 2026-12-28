'use strict';
const $=id=>document.getElementById(id),clone=structuredClone;
const key='folio.luma.v1'+(location.search?'_test':'');
const fresh=()=>({queue:[],filter:['','',''],versions:[],batch:[],draft:'',seen:false,events:[]});
let db,s=fresh(),err='',request=0,added=0,opening,active,playing=false,previous=null,clock;
const by=id=>db.projects.find(p=>p.id===id);
const notice=t=>{$('status').textContent=t;clearTimeout(clock);clock=setTimeout(()=>$('status').textContent='',3200)};
const fail=(field,t)=>{err=field;notice(t)};
function results(){
 const [r,m,q]=s.filter;
 return db.projects.filter(p=>(!r||r===p.role)&&(!m||m===p.medium)&&[p.name,p.en,p.id].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
}
function snap(){return {active:$('detail').open?active:null,queue:[...s.queue],filter:[...s.filter],shown:results().map(p=>p.id),draft:s.draft,versions:s.versions.map(v=>v.name),failed:s.batch.filter(x=>!x.ok).map(x=>x.j),added,error:err,depth:+$('detail').open + +$('light').open,focus:document.activeElement.id}}
function save(){sessionStorage.setItem(key,JSON.stringify(s))}
function log(op,arg){
 const after=snap(),before=previous||{};
 const changed=Object.keys(after).filter(k=>JSON.stringify(after[k])!==JSON.stringify(before[k]));
 s.events.push({number:(s.events.at(-1)?.number||0)+1,op,arg:clone(arg??null),changed,state:after});
 if(s.events.length>150)s.events.shift();previous=after;save()
}
function renderLog(){
 $('jump').replaceChildren(...s.events.map((v,j)=>new Option('#'+v.number+' · '+v.op,j)));$('jump').selectedIndex=s.events.length-1;
 $('event').textContent=JSON.stringify(s.events.at(-1)||'还没有操作',null,2)
}
function dump(name,obj){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)
}
function card(p){
 return '<article><button class="art" id="detail-'+p.id+'" data-do="detail" data-id="'+p.id+'" aria-label="查看'+p.name+'"><img alt="'+p.en+'" src="../input/'+p.image+'"></button><div class="caption"><div><small>'+p.id+'　/　'+p.year+'</small><h3>'+p.name+' <em>'+p.en+'</em></h3><span>'+p.role+' · '+p.medium+'</span></div><button class="add" data-do="'+(s.queue.includes(p.id)?'remove':'add')+'" data-id="'+p.id+'" aria-label="'+(s.queue.includes(p.id)?'移出':'加入')+p.name+'">'+(s.queue.includes(p.id)?'✓':'＋')+'</button></div></article>'
}
function sync(){
 $('line').textContent='展示序列 ('+s.queue.length+')';
 for(const b of document.querySelectorAll('.add')){
  const yes=s.queue.includes(b.dataset.id);b.dataset.do=yes?'remove':'add';b.textContent=yes?'✓':'＋';b.setAttribute('aria-label',(yes?'移出':'加入')+by(b.dataset.id).name)
 }
 $('list').innerHTML=s.queue.map((id,j)=>'<div class="entry"><b>0'+(j+1)+'</b><img src="../input/'+by(id).image+'" alt=""><button data-do="detail" data-id="'+id+'">'+by(id).name+'</button><button data-do="up" data-id="'+id+'" '+(!j?'disabled':'')+'>上移</button><button data-do="remove" data-id="'+id+'">移除</button></div>').join('')||'<p>还没有选择作品。<a href="#gallery">从作品页添加</a></p>';
 $('present').disabled=$('clear').disabled=$('export').disabled=!s.queue.length
}
function render(){
 ['role','medium','search'].forEach((id,j)=>$(id).value=s.filter[j]);
 const shown=results();$('count').textContent=shown.length+' / '+db.projects.length+' 件';
 $('cards').innerHTML=shown.map(card).join('')||'<div class="empty"><h3>没有匹配的作品</h3><p>请减少筛选条件，或从全部作品重新选择。</p><button data-do="reset">显示全部</button></div>';sync()
}
function route(){
 const sections=['gallery','queue','tool','log'];const page=sections.includes(location.hash.slice(1))?location.hash.slice(1):'gallery';
 sections.forEach(k=>$(k).hidden=k!==page);
 for(const a of document.querySelectorAll('nav a'))if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 $('menu').setAttribute('aria-expanded','false');$('nav').classList.remove('open');
 if(page==='log')renderLog();if(page==='tool')tool();window.scrollTo(0,0)
}
function detail(id){
 const p=by(id);active=id;
 $('detailBody').innerHTML='<img src="../input/'+p.image+'" alt="'+p.en+'"><small>'+p.id+' / '+p.role+' · '+p.medium+' / '+p.year+'</small><h2>'+p.name+' · '+p.en+'</h2><p>'+p.description+'</p>';
 $('next').hidden=!playing;$('detail').setAttribute('aria-label',p.name);
 if(!$('detail').open)$('detail').showModal();$('closeDetail').focus()
}
function dismiss(){
 if($('light').open){$('light').close();$('zoom').focus()}
 else if($('detail').open){$('detail').close();playing=false;opening?.focus()}
}
function tool(){}


tool=function(){
 $('feature').innerHTML='<details id="guide"><summary>键盘怎么用？</summary><p>Tab 移动焦点，Enter 打开作品。选放大作品后按两次 Esc，可逐层回到原作品。加入作品时会播报状态。</p></details><p><a href="#gallery">返回作品并选择一件</a></p>'
};



function act(op,arg){
 err='';
 switch(op){
 case 'add':case 'remove':case 'up':{
  if(!by(arg)){fail('id','未找到项目编号');break}
  const j=s.queue.indexOf(arg);
  if(op==='add'&&j<0)s.queue.push(arg);
  if(op==='remove'&&j>=0)s.queue.splice(j,1);
  if(op==='up'&&j>0)[s.queue[j],s.queue[j-1]]=[s.queue[j-1],arg];
  sync();notice(by(arg).name+' · 展示序列共 '+s.queue.length+' 件');break
 }
 case 'clear':s.queue=[];sync();break;
 case 'detail':if($('detail').open){fail('depth','请先关闭详情');break}if(!by(arg)){fail('id','未找到项目编号');break}opening=$( 'detail-'+arg);if($('gallery').hidden)opening=document.activeElement;detail(arg);break;
 case 'zoom':if(!$('detail').open||$('light').open){fail('depth','请先打开详情');break}
  $('big').innerHTML=$('detailBody').querySelector('img').outerHTML;$('light').setAttribute('aria-label','作品放大');$('light').showModal();$('closeZoom').focus();break;
 case 'escape':dismiss();break;
 case 'next':if($('detail').open&&s.queue.length){detail(s.queue[(s.queue.indexOf(active)+1)%s.queue.length])}break;
 case 'reset':case 'filter':
  if(op==='reset')arg=['','',''];
  if(!Array.isArray(arg)||arg.length!==3||arg.some(v=>typeof v!=='string')||arg[0]&&!db.projects.some(x=>x.role===arg[0])||arg[1]&&!db.projects.some(x=>x.medium===arg[1])){fail('filter','筛选字段不合法');break}
  ++request;s.filter=[...arg];render();break;
 
 
 
 default:fail('op','不支持的操作')
 }
 log(op,arg);return snap()
}
async function filter(values,delay=48){
 const ticket=++request;await new Promise(r=>setTimeout(r,delay));
 if(ticket!==request)return false;act('filter',values);return true
}
function reset(){
 ++request;dismiss();dismiss();s=fresh();added=0;err='';render();save();route();document.activeElement.blur();previous=snap()
}
async function boot(){
 db=await (await fetch('../input/catalog.json')).json();
 if(!location.search)s=JSON.parse(sessionStorage.getItem(key)||'null')||s;previous=s.events.at(-1)?.state||snap();
 for(const k of ['author','headline','mark'])$(k).textContent=db[k];$('toolTitle').textContent=$('toolLink').textContent=db.tool;$('signature').textContent=db.author+'　/　'+db.mark;
 for(const k of ['role','medium'])for(const value of new Set(db.projects.map(x=>x[k])))$(k).add(new Option(value,value));
 for(const k of ['role','medium','search'])$(k).oninput=()=>filter(['role','medium','search'].map(j=>$(j).value));
 $('reset').onclick=()=>act('reset');$('clear').onclick=()=>act('clear');
 $('present').onclick=()=>{playing=true;act('detail',s.queue[0])};
 $('next').onclick=()=>act('next');
 $('export').onclick=()=>dump('selection',s.queue.map(by));$('journal').onclick=()=>dump('events',s.events.map(x=>[x.op,x.arg]));
 $('jump').onchange=()=>{$('event').textContent=JSON.stringify(s.events[$('jump').value],null,2)};
 $('menu').onclick=()=>{$('menu').setAttribute('aria-expanded',String($('nav').classList.toggle('open')))};
 for(const a of document.querySelectorAll('nav a'))a.onclick=()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false')};
 document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)act(b.dataset.do,b.dataset.id)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav').classList.contains('open')){$('menu').click();$('menu').focus()}});
 $('zoom').onclick=()=>act('zoom');$('closeDetail').onclick=$('closeZoom').onclick=()=>act('escape');
 for(const d of [$('detail'),$('light')])d.oncancel=e=>{e.preventDefault();act('escape')};
 
 render();route();window.onhashchange=route;window.studio={act,snap,reset,filter,log:()=>clone(s.events)}
}
boot().catch(()=>notice('目录未能打开，请从项目根目录启动静态服务并刷新。'));
