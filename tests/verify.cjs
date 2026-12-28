const fs=require('fs'),cp=require('child_process'),assert=require('node:assert/strict'),path=require('path'),{chromium}=require('playwright'),os=require('os');
const root=path.resolve(__dirname,'..'),port=process.env.PORT||8080,base='http://127.0.0.1:'+port+'/',out=process.env.PROOF_DIR;
const server=cp.spawn('python',['-m','http.server',String(port),'--bind','127.0.0.1','--directory',root],{stdio:'ignore'});
const catalog=require('../input/catalog.json'),theme=catalog.theme,[a,b,c,d,e,f]=catalog.projects.map(p=>p.id);
(async()=>{let browser;try{
 browser=await chromium.launch({channel:'chrome'});const errors=[],proof={};
 console.log('Windows',os.release(),'Chrome',browser.version(),'Node',process.version,'Playwright',require('playwright/package.json').version,cp.execFileSync('python',['-V'],{encoding:'utf8'}).trim());
 const shot=async(p,n)=>{if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,n+'.png'),fullPage:true,animations:'disabled'})}};
 for(const [width,height] of [[1366,768],[390,844]]){
  const p=await browser.newPage({viewport:{width,height},locale:'zh-CN',reducedMotion:'reduce'});
  p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.route('**/*',r=>{if(!r.request().url().startsWith(base)){errors.push('external request');return r.abort()}return r.continue()});
  const click=id=>p.locator('#'+id).click(),check=async()=>{assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))};
  const current=()=>p.evaluate(()=>studio.snap()),nav=async id=>{if(width<700)await click('menu');await p.locator('nav a[href="#'+id+'"]').click();await p.waitForFunction(id=>!document.getElementById(id).hidden,id);await check()};
  await p.goto(base+'reference/');await p.waitForFunction(()=>window.studio&&[...document.images].every(x=>x.naturalWidth));assert.equal(server.exitCode,null);
  assert.equal(await p.locator('article').count(),6);await check();await shot(p,'gallery-'+width);
  if(width<700){await click('menu');await p.keyboard.press('Escape');assert.equal(await p.locator('#menu').getAttribute('aria-expanded'),'false')}
  await p.selectOption('#role',catalog.projects[0].role);await p.selectOption('#medium',catalog.projects[0].medium);await p.waitForFunction(()=>studio.snap().shown.length===2);assert.deepEqual((await current()).shown,[a,e]);
  const stale=await p.evaluate(async()=>{const s=studio;return Promise.all([s.filter(['','','404'],100),s.filter(['','',''],1)])});assert.deepEqual(stale,[false,true]);
  for(const id of [a,b,c,b])await p.locator('.add[data-id="'+id+'"]').click();
  assert.deepEqual((await current()).queue,[a,c]);
  await nav('queue');await p.locator('[data-do=up]').last().click();assert.deepEqual((await current()).queue,[c,a]);await p.locator('[data-do=up]').last().click();await click('present');await click('next');assert((await p.innerText('#detailBody')).includes(c));await click('closeDetail');
  const [dl]=await Promise.all([p.waitForEvent('download'),click('export')]);assert.deepEqual(JSON.parse(fs.readFileSync(await dl.path(),'utf8')).map(x=>x.id),[a,c]);
  await nav('tool');await p.goBack();await p.waitForFunction(()=>!document.getElementById('queue').hidden);await p.goForward();await p.waitForFunction(()=>!document.getElementById('tool').hidden);
  await p.reload();await p.waitForFunction(()=>window.studio&&!document.getElementById('tool').hidden);assert.deepEqual((await current()).queue,[a,c]);
   await p.focus('summary');await p.keyboard.press('Enter');assert(await p.locator('details').evaluate(v=>v.open));await nav('gallery');await p.focus('#detail-'+a);
   await p.keyboard.press('Enter');await p.waitForSelector('#detail[open]');await p.keyboard.press('Tab');assert.equal((await current()).focus,'zoom');await p.keyboard.press('Enter');await p.waitForSelector('#light[open]');await shot(p,'zoom-'+width);
   for(const focus of ['zoom','detail-'+a]){await p.keyboard.press('Escape');await p.waitForFunction(id=>document.activeElement.id===id,focus)}
   await p.focus('.add');await p.keyboard.press('Enter');assert((await p.innerText('#status')).includes('展示序列'));await nav('tool')
  await check();await shot(p,'feature-'+width);await nav('log');await p.selectOption('#jump','0');assert.equal(JSON.parse(await p.innerText('#event')).number,1);
  await p.goto(base+'tests/replay.html');await p.waitForFunction(()=>window.report?.rows);const result=()=>p.evaluate(()=>window.report);
  const full=await result();assert.deepEqual(full.first,null,JSON.stringify(full.first));await click('base');assert.equal((await result()).rows.length,6);assert.equal((await result()).first,null);
  await click('negative');const negative=(await result()).first;assert.deepEqual(negative,{step:2,field:'queue'});
  for(let j=0;j<2;j++){await p.locator('#file').setInputFiles(path.join(root,'input/events.json'));await p.waitForFunction(()=>!window.report.first&&!document.getElementById('file').value);assert.deepEqual(await result(),full)}
  await check();proof[width]={full,negative,stale};console.log(theme,width+'x'+height,'gallery 6; filter 2; queue',a,c,'history, export, feature PASS; replay',full.rows.length,'x2; negative 2.queue');await p.close()
 }
 assert.deepEqual(errors,[]);if(out)fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(proof,null,2)+'\n');
 console.log('local requests only; page errors 0; PASS')
}finally{if(browser)await browser.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1})
