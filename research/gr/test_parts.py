"""Local browser smoke test, deliberately without a compiler endpoint."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import os,glob
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,**kwargs,directory=os.getenv('SHOWHTML','/root/showhtml'))
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 opts=glob.glob('/root/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell')
 b=p.chromium.launch(**({'executable_path':opts[0]} if opts else {}),args=['--enable-unsafe-swiftshader'])
 g=b.new_page(viewport={'width':410,'height':830})
 errors=[];modules=[]
 g.on('pageerror',lambda e:print('error',str(e)[:155]) or errors.append(str(e)[:130]))
 g.on('request',lambda r:modules.append(r.url) if '/modules/' in r.url or '/compiler/' in r.url else None)
 base=f'http://127.0.0.1:{srv.server_port}'
 g.set_default_timeout(100000)
 g.add_init_script('const frame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>setTimeout(()=>frame(cb),90)')
 g.goto(base+'/ct/')
 g.click('button[lang=en]')
 g.fill('#q','Gammoth')
 g.wait_for_selector('h2:text("Gammoth")')
 print(g.inner_text('main')[:160],flush=True)
 g.click('nav button:last-child')
 assert g.locator('article').count()==1
 g.goto(base+'/ct/js/')
 g.wait_for_selector('#partChoice:enabled',state='attached')
 g.click('#partBox summary')
 g.click('#partChoice')
 g.click('#partSlot0')
 print(g.inner_text('#panel')[:650],flush=True)
 g.click('#partHit')
 g.click('#toggle')
 for _ in range(5):
  g.wait_for_timeout(1300);print(g.inner_text('#status'),g.inner_text('#error')[:150],g.inner_text('#partResult'),modules[-1:],flush=True)
  if '→' in g.inner_text('#partResult'):break
 g.wait_for_function("document.querySelector('#partResult').textContent.includes('→')")
 print(g.inner_text('#partResult'),flush=True)
 g.click('button[lang=ja]')
 print(g.inner_text('#panel')[:520],flush=True)
 g.goto(base+'/ct/js/action/')
 g.wait_for_selector('#partChoice:enabled',state='attached')
 g.click('#partBox summary')
 g.fill('#partName','巨兽测试')
 g.click('#partSave')
 print(g.inner_text('#panel')[:530],flush=True)
 g.goto(base+'/ct/js/')
 g.wait_for_selector('#partChoice:enabled',state='attached')
 print(g.text_content('#partChoice'),errors,flush=True)
 assert '巨兽测试' in g.text_content('#partChoice') and not errors
 b.close()
