"""Thousands of random clicks and wrong inputs, every box with junk twice, and the whole journey twice in a row.
Run: python tests/browser/random_clicks.py   (setup as in walkthrough.py)"""
import asyncio,subprocess,os,time,random,pathlib,sys
from playwright.async_api import async_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
s=subprocess.Popen(['node','server.js'],env={**os.environ,'PORT':'3240','GEMINI_API_KEY':'k','GEMINI_URL':'http://localhost:4010'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);f=subprocess.Popen(['node','tests/browser/fake-gemini.js'],stdout=subprocess.DEVNULL);time.sleep(1.3)
BAD=['','   ','lol','???','🍰🍰','<b>x</b>"\'`${1}','soon','31 February','-5','a'*3000,'null','yes and no','15 February','₹15,000','I approve, two rounds','Home, menu','\\n\\n','अगले हफ्ते']
MSG=['','Website for my salon. Online booking and payment. No login. Customers should see their past orders. Maybe a blog.',open('tests/browser/expenses.txt',encoding='utf-8').read(),'Need a logo for my gym by 20 January.','Build a modern website quickly','asdf',subprocess.run(['node','--input-type=module','-e',"import {PARADOX} from './tests/long.js';process.stdout.write(PARADOX)"],capture_output=True,text=True).stdout,'🍰 website chahiye jaldi, budget 20k']
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch();errs=[];clicks=0;blank=0;ready=0
    for seed in range(40):
      random.seed(seed);c=await b.new_context(viewport={'width':random.choice([375,1280]),'height':850});g=await c.new_page()
      g.on('pageerror',lambda e,seed=seed:errs.append((seed,str(e))));g.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
      async def nopop(x): await x.close()
      c.on('page',lambda x:asyncio.ensure_future(nopop(x)) if x!=g else None)
      await g.goto('http://localhost:3240/')
      for n in range(170):
        r=await g.evaluate('''([t,msg,k])=>{const v=[...document.querySelectorAll('button:not([disabled]),summary,mark,.words span,input,textarea,select')].filter(e=>e.offsetParent&&e.id!='restart'||(e.id=='restart'&&k<.03));if(!v.length)return 'none';const e=v[Math.floor(k*v.length)];
          if(e.matches('input[type=text],textarea')){e.focus();e.value=e.id=='text'?msg:t;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));if(e.isConnected)e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return 'type'}
          if(e.matches('select')){e.selectedIndex=Math.floor(Math.random()*e.options.length);e.dispatchEvent(new Event('change',{bubbles:true}));return 'select'}
          if(e.dataset.do=='print')return 'skip';e.click();if(e.isConnected&&k>.7)e.click();return 'click'}''',[random.choice(BAD),random.choice(MSG),random.random()])
        clicks+=1
        if n%10==0:
          await g.wait_for_timeout(25);t=await g.inner_text('#app')
          if len(t.strip())<60: blank+=1
          if 'undefined' in t or 'NaN' in t or '[object' in t: errs.append((seed,'bad text'+[l for l in t.split('\n') if 'undefined' in l or 'NaN' in l or '[object' in l][0][:120]))
      await c.close()
    print('actions',clicks,'script errors',len(errs),'blank screens',blank);print(errs[:6])
    # every box with every bad value, twice, on the questions page
    g=await b.new_page();e2=[];g.on('pageerror',lambda e:e2.append(str(e)));await g.goto('http://localhost:3240/');await g.click('text=Bakery website');await g.click('button:text-is("Continue")');await g.click('button:has-text("Basic review")');await g.click('#tab-questions');await g.click('text=Show the other')
    junk=['','   ','lol','???','🍰','null'];res=0
    for i in range(2):
      for k in await g.evaluate("[...document.querySelectorAll('.question input')].map(x=>x.id)"):
        for v in junk:
          await g.fill(f'[id="{k}"]',v);await g.press(f'[id="{k}"]','Enter')
          if await g.locator(f'[id="{k}"]').count(): res+=await g.locator('.question .error').count()>0
          else: print('ACCEPTED',k,repr(v))
    print('junk refused',res,'state',(await g.inner_text('.state'))[:60].replace('\n',' '),'errors',e2)
    # the whole journey twice in a row without reloading
    for i in range(2):
      (g.on('dialog',lambda d:asyncio.ensure_future(d.accept())) if i==0 else None)
      await g.click('#restart');await g.click('text=Bakery website');await g.click('button:text-is("Continue")');await g.click('button:has-text("Review with AI")');await g.wait_for_selector('.state');await g.click('#tab-questions')
      for _ in (1,2):
        if not await g.is_visible('text=Use a sample reply'): await g.click('summary:has-text("whole reply")')
        await g.click('text=Use a sample reply');await g.click('text=Match to questions');await g.click('text=Save these answers')
      await g.fill('#c-care','No care after launch');await g.click('text=Save my choice');await g.click('text=The client said OK');print('journey',i+1,(await g.inner_text('.state strong')))
    await b.close()
try: asyncio.run(m())
finally: s.kill();f.kill()
