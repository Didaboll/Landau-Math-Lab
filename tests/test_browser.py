from pathlib import Path
from playwright.sync_api import sync_playwright
import json, tempfile
ROOT=Path(__file__).resolve().parents[2]
URL='https://landau.test/chapter.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
 page=ctx.new_page(); errs=[]; matherr=[]; console=[]
 page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:console.append(m.text) if m.type in ['error','warning'] else None)
 html=(ROOT/'landau_math_lab_7_chapter.html').read_text()
 def load(data=None):
  # The execution environment blocks file:// and network navigation; emulate browser storage.
  shim='<script>window.__storage='+json.dumps(data or {})+';Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>window.__storage[k]??null,setItem:(k,v)=>window.__storage[k]=String(v),removeItem:k=>delete window.__storage[k]}});</script>'
  page.set_content(html.replace('<head>','<head>'+shim,1),wait_until='load')
 def reload():
  global page
  data=page.evaluate('window.__storage');h=page.evaluate('location.hash');page.close();page=ctx.new_page();page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:console.append(m.text) if m.type in ['error','warning'] else None);page.on('dialog',lambda dialog:dialog.accept());load(data);page.evaluate('(h)=>location.hash=h',h)
 load();page.wait_for_function('window.MathJax && MathJax.startup && MathJax.startup.promise && document.querySelectorAll("mjx-container").length>0',timeout=20000)
 print('home',page.title(),page.locator('mjx-container').count(),flush=True)
 page.screenshot(path=str(ROOT/'landau7_home_preview.png'),full_page=False)
 sections=page.evaluate('CHAPTER.map(s=>s.id)'); routes=['home','map','theory']+['lesson/'+s for s in sections]+['labs','practice','final','exam','progress','tools','sources','diagnostic']
 violations=[]; count=0
 for w in [1440,1024,768,390,320]:
  page.set_viewport_size({'width':w,'height':900})
  for route in routes:
   page.evaluate('(r)=>{location.hash=r}',route)
   page.wait_for_timeout(90)
   page.evaluate('MathJax.startup.promise.then(()=>true)')
   # allow queued typesetting to finish
   if route.startswith('lesson/') or route in ['labs','practice','final','diagnostic','tools','home']:
    page.wait_for_function('document.querySelectorAll("mjx-container").length>0',timeout=10000)
   page.wait_for_timeout(50)
   result=page.evaluate('''() => ({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,errors:[...document.querySelectorAll('mjx-merror,[data-mjx-error]')].map(e=>e.getAttribute('data-mjx-error')||e.textContent)})''')
   if result['sw']>result['cw']+1:violations.append([w,route,result['sw'],result['cw']])
   if result['errors']:matherr.append([w,route,result['errors']])
   count+=1
  print('width',w,'done',flush=True)
 print('routes',count,'overflow',violations,'math errors',matherr[:12],'page errors',errs,'console',console[:12],flush=True)
 page.set_viewport_size({'width':1440,'height':1000});page.evaluate('location.hash="lesson/levi"');page.wait_for_timeout(500);page.screenshot(path=str(ROOT/'landau7_theory_preview.png'))
 page.evaluate('location.hash="labs"');page.wait_for_timeout(600);labs=page.locator('.lab');assert labs.count()==10
 for i in range(labs.count()):
  lab=labs.nth(i);slider=lab.locator('input[type=range]').first; before=lab.locator('.frame svg').inner_html();slider.evaluate('(el)=>{el.value=el.max;el.dispatchEvent(new Event("input",{bubbles:true}))}');assert lab.locator('.frame svg').inner_html()!=before or i==4
  lab.locator('[data-reset]').click();assert lab.locator('.frame svg').inner_html()==before
  with page.expect_download() as dl:lab.locator('[data-export]').click()
  assert dl.value.suggested_filename.endswith('.svg')
  if lab.locator('[data-step]').count():lab.locator('[data-step]').click();lab.locator('[data-reset]').click();lab.locator('[data-play]').click();page.wait_for_timeout(120);lab.locator('[data-play]').click();lab.locator('[data-reset]').click()
 labs.nth(8).scroll_into_view_if_needed();page.screenshot(path=str(ROOT/'landau7_lab_preview.png'))
 print('10 labs slider/reset/export; 4 animations',flush=True)
 page.evaluate('location.hash="lesson/levi"');page.wait_for_timeout(250);page.locator('#ans-cov-020').fill('-2*a*a*r*r*r');page.locator('[data-check="cov-020"]').click();assert 'Подтверждено' in page.locator('#fb-cov-020').inner_text();page.locator('#ans-cov-020').fill('2*a^2*r^3');page.locator('[data-check="cov-020"]').click();assert 'Не совпадает' in page.locator('#fb-cov-020').inner_text();page.locator('#ans-cov-020').fill('sin(r)');page.locator('[data-check="cov-020"]').click();assert 'Не установлено' in page.locator('#fb-cov-020').inner_text();page.locator('#ans-cov-020').fill('-2*a^2*r^3');page.locator('[data-check="cov-020"]').click();page.locator('[data-read="levi"]').click();page.locator('[data-bookmark="levi"]').click()
 reload();page.wait_for_timeout(400);assert page.locator('#ans-cov-020').input_value()=='-2*a^2*r^3';assert 'Прочитано' in page.locator('[data-read="levi"]').inner_text()
 print('CAS confirmed/refuted/unknown and reload',flush=True)
 page.evaluate('location.hash="exam"');page.wait_for_timeout(200);page.locator('#exam-count').fill('2');page.locator('#exam-minutes').fill('10');page.locator('#start-exam').click();assert page.locator('[data-task]').count()==2;assert page.locator('.solution').count()==0;page.locator('textarea').first.fill('Самостоятельный вывод');reload();page.wait_for_timeout(300);assert page.locator('textarea').first.input_value()=='Самостоятельный вывод';page.locator('#finish-exam').click();page.wait_for_timeout(300);assert page.locator('.solution').count()==2;page.locator('.solution summary').first.click();page.locator('[data-rubric]').first.check();assert '0/0' in page.locator('#exam-summary').inner_text();print('exam start, hide, persist, submit, rubric',flush=True)
 page.evaluate('location.hash="progress"');page.wait_for_timeout(200)
 with page.expect_download() as d:page.locator('#export-progress').click()
 file=Path(tempfile.mktemp(suffix='.json'));d.value.save_as(file);raw=json.loads(file.read_text());assert raw['read']==['levi'];page.locator('#clear-progress').click();assert '0/11' in page.locator('.numgrid').inner_text();page.locator('#import-progress').set_input_files(str(file));page.wait_for_timeout(300);assert '1/11' in page.locator('.numgrid').inner_text();file.unlink();print('export, clear and import',flush=True)
 page.evaluate('location.hash="tools"');page.wait_for_timeout(200);page.locator('#search').fill('кручение');assert page.locator('#search-out a').count()>0;page.locator('#notes').fill('Тест заметки');reload();page.wait_for_timeout(300);assert page.locator('#notes').input_value()=='Тест заметки';page.locator('#theme').click();assert page.locator('html').get_attribute('data-theme')=='dark';page.set_viewport_size({'width':390,'height':844});page.evaluate('location.hash="lesson/levi"');page.wait_for_timeout(300);page.screenshot(path=str(ROOT/'landau7_mobile_preview.png'));page.locator('#mobile-nav').click();assert page.locator('#sidebar').is_visible();page.locator('#sectionnav a').first.click();page.wait_for_timeout(200);assert not page.locator('#sidebar').is_visible();print('search, notes, dark mode and mobile nav',flush=True)
 print('FINAL',json.dumps({'routes':count,'overflow':violations,'math_errors':matherr,'page_errors':errs,'console_warnings':console},ensure_ascii=False),flush=True);b.close()
