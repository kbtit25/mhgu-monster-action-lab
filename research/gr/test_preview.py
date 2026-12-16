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
 g=b.new_page(viewport={'width':540,'height':420})
 errors=[];modules=[]
 g.on('pageerror',lambda e:print('error',str(e)[:155]) or errors.append(str(e)[:130]))
 g.on('request',lambda r:modules.append(r.url) if '/modules/' in r.url or '/compiler/' in r.url else None)
 url=f'http://127.0.0.1:{srv.server_port}/ct/js/'
 g.goto(url)
 g.on("console",lambda c:print(c.type,c.text[:140]) if c.type=="error" else None)
 g.wait_for_function('!!document.querySelector("#toggle").onclick',timeout=140000)
 g.evaluate("()=>{document.querySelector('#toggle').click();document.querySelector('#forecast').click()}")
 for _ in range(20):
  g.wait_for_timeout(2500)
  print(g.inner_text("#status"),g.inner_text("#forecast-status"),len(modules),flush=True)
  if g.evaluate("window.jmrForecastStats?.finished>0"):break
 g.wait_for_function('window.jmrForecastStats?.finished>0||document.querySelector("#error").textContent',timeout=140000)
 print('battle',g.inner_text('#error')[:120],g.inner_text('#forecast-status'),errors,flush=True)
 assert not g.inner_text('#error')
 g.evaluate("()=>{document.querySelector('#toggle').click();document.querySelector('#probe-floor').click()}")
 g.mouse.click(294,315)
 g.wait_for_function("document.querySelector('#forecast-title').textContent.includes('黄点')",timeout=15000)
 print('probe',g.inner_text('#forecast-list')[:100],flush=True)
 g.goto(url+'action/')
 g.wait_for_function("document.querySelector('#actions').options.length>0||document.querySelector('#error').textContent",timeout=140000)
 g.wait_for_function("document.querySelector('#meta').textContent.includes('动画')||document.querySelector('#error').textContent",timeout=140000)
 print('atlas',g.inner_text('#error')[:125],g.inner_text('#status')[:100],errors)
 print('resources',len(modules),[x for x in modules if '/compiler/' in x])
 assert not errors and not g.inner_text('#error') and not any('/compiler/' in x for x in modules)
 b.close()
