import glob,os,threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
os.chdir(os.getenv('SITE','/root/showhtml/monster-lab'))
srv=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
base=os.getenv('URL',f'http://127.0.0.1:{srv.server_port}/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=glob.glob('/root/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell')[0],args=['--enable-unsafe-swiftshader'])
 g=b.new_page(viewport={'width':412,'height':800})
 g.set_default_timeout(100000)
 g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else (print('BLOCKED',r.request.url[:90]),r.abort()))
 g.on('pageerror',lambda e:print('error',str(e)[:160],flush=True))
 g.on('requestfailed',lambda r: print('failed',r.url[:120],r.failure,flush=True))
 g.on('response',lambda r:print(r.status,r.url[:120],flush=True) if r.status>=400 else None)
 g.add_init_script('const frame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>setTimeout(()=>frame(cb),120)')
 for path in os.getenv('TEST','index jmr/ jmr/action/ ct/js/ ct/js/action/ jlg/action/').split():
  g.goto(base+('' if path=='index' else path))
  if path=='index':
   g.wait_for_selector('article')
   print('catalog',g.locator('article').count(),g.locator('article a').first.get_attribute('href'),flush=True)
  else:
   g.wait_for_function("!!document.querySelector('#partChoice:not(:disabled)')||document.querySelector('#error').textContent||document.querySelector('#status').textContent.includes('失败')")
   print(path,g.inner_text('#status'),g.inner_text('#error')[:100],flush=True)
   if not path.endswith('action/') and g.is_enabled('#partChoice'):
    g.evaluate("document.querySelector('#toggle').click();document.querySelector('#forecast').click()")
    g.wait_for_function("document.querySelector('#status').textContent.includes('次更新')||document.querySelector('#error').textContent",polling=80)
    print('running',g.inner_text('#status'),g.inner_text('#error')[:120],flush=True)
    g.wait_for_function("window.jmrForecastStats?.finished>0||document.querySelector('#error').textContent",polling=150)
    print('forecast',g.inner_text('#forecast-status'),g.inner_text('#error')[:140],flush=True)
   elif path.endswith('action/'):
    g.wait_for_function("document.querySelector('#meta').textContent.includes('动画')||document.querySelector('#error').textContent")
    print('atlas',g.inner_text('#meta')[:76],g.inner_text('#error')[:120],flush=True)
 b.close()
