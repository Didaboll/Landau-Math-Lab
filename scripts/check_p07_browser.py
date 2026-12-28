#!/usr/bin/env python3
"""P07 acceptance against a running static preview (no real learner data).

Requires Python Playwright and a Chromium executable or installed Playwright Chromium.
All HTTP(S) except the local preview is blocked; external requests are test failures.
"""
import argparse
import concurrent.futures
import json
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import build_opener, ProxyHandler
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--base-url', default='http://127.0.0.1:4321/')
parser.add_argument('--chromium', help='Path to a local Chromium executable')
parser.add_argument('--out', type=Path)
args = parser.parse_args()
base = args.base_url.rstrip('/') + '/'
origin = urlparse(base).netloc
assert urlparse(base).hostname in ('127.0.0.1','localhost','::1'), 'Use local preview only'
registry = json.loads((ROOT/'docs/curriculum/registry.json').read_text())
routes = json.loads((ROOT/'docs/curriculum/P04-routes.json').read_text())['routes']
ids = [r[0] for r in registry['chapters']]
assert len(ids) == 436 and len(routes) == 12
results = {'base_url':base,'chapter_http':0,'routes':0,'layouts':0,'external_requests':[],'page_errors':[],'bad_local_responses':[]}

def check_chapter(id):
    url = base+'math/'+id.lower()+'/'
    with build_opener(ProxyHandler({})).open(url, timeout=30) as resp:
        html = resp.read().decode('utf-8')
        assert resp.status == 200 and id in html and 'Статус: запланировано.' in html, url
    return id

with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
    results['chapter_http'] = len(list(ex.map(check_chapter,ids)))

with sync_playwright() as pw:
    opts = {'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
    if args.chromium: opts['executable_path'] = args.chromium
    browser = pw.chromium.launch(**opts)
    results['browser'] = browser.version
    ctx = browser.new_context(viewport={'width':1024,'height':900},color_scheme='light',service_workers='block')
    def intercept(route):
        u = urlparse(route.request.url)
        if u.scheme in ('http','https') and u.netloc != origin:
            results['external_requests'].append(route.request.url); route.abort()
        else: route.continue_()
    ctx.route('**/*',intercept)
    page = ctx.new_page()
    page.on('pageerror', lambda e: results['page_errors'].append(str(e)))
    page.on('response', lambda r: results['bad_local_responses'].append([r.status,r.url]) if urlparse(r.url).netloc==origin and r.status>=400 else None)
    def go(path=''):
        resp=page.goto(base+path,wait_until='networkidle'); assert resp and resp.status == 200, path
    go('math/')
    listed = page.locator('main a[href]').evaluate_all('(xs)=>xs.map(x=>x.href)')
    assert all(base+'math/'+i.lower()+'/' in listed for i in ids)
    results['chapter_links']=len(ids)
    go('math/ten-12/')
    expect(page.locator('main')).to_contain_text('Прототип не принят')
    expect(page.locator('main a[href$="legacy/ten-12.html"]')).to_be_visible()
    assert page.locator('main a[href*="/math/"]').count() > 0
    results['legacy_warning_and_prerequisites']=True
    go('routes/')
    selector=page.locator('#p07-route')
    expect(selector).to_be_visible()
    selector.scroll_into_view_if_needed()
    expect(selector.locator('option')).to_have_count(12)
    for r in routes:
        selector.select_option(r['id'])
        panel=page.locator('section[aria-label="Выбор учебного маршрута"]')
        expect(panel.locator('p')).to_contain_text(str(r['chapters'])+' глав.')
        expect(panel.locator('a')).to_have_attribute('href',urlparse(base).path+'math/'+r['order'][0].lower()+'/')
        results['routes']+=1
    go('smoke/')
    expect(page.locator('.katex-mathml math')).to_have_count(2)
    btn=page.get_by_role('button',name='Тест интерактивности: 0'); btn.scroll_into_view_if_needed(); btn.click()
    expect(page.get_by_role('button',name='Тест интерактивности: 1')).to_be_visible()
    results['katex_mathml_and_react']=True
    go('')
    search=page.get_by_role('button',name='Поиск'); search.click()
    searchbox=page.locator('dialog input').first
    expect(searchbox).to_be_visible(); searchbox.fill('FND-01')
    result=page.locator('dialog a[href*="/math/fnd-01/"]').first
    expect(result).to_be_visible(timeout=20000)
    result.click(); expect(page.locator('h1')).to_contain_text('FND-01')
    go('')
    page.get_by_role('button',name='Поиск').click()
    searchbox=page.locator('dialog input').first
    searchbox.fill('Ковариантное дифференцирование тензорных полей')
    expect(page.locator('dialog a[href*="/math/ten-12/"]').first).to_be_visible(timeout=20000)
    results['local_search']=True
    results['cyrillic_search']=True
    screens=['','math/','math/fnd-01/','math/ten-12/','math/dt-18/','routes/','smoke/']
    def set_theme(theme):
        current=page.locator('html').get_attribute('data-theme')
        if current != theme:
            menu=page.locator('nova-mobile-menu-toggle:visible')
            if menu.count(): menu.click()
            page.locator('astro-theme-toggle:visible').first.click()
            expect(page.locator('html')).to_have_attribute('data-theme',theme)
            if menu.count(): menu.click()
    for w in [320,390,768,1024,1440]:
        page.set_viewport_size({'width':w,'height':900})
        go('')
        for theme in ['light','dark']:
            set_theme(theme)
            for path in screens:
                go(path)
                expect(page.locator('html')).to_have_attribute('data-theme',theme)
                dims=page.evaluate('''() => ({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth, title:(()=>{const x=getComputedStyle(document.querySelector('main h1')||document.querySelector('h1'));return [x.backgroundImage,x.color,x.webkitTextFillColor]})()})''')
                assert dims['scroll'] <= dims['client']+1,(w,theme,path,dims)
                assert dims['title'][0]=='none' and dims['title'][1]==dims['title'][2], (w,theme,path,dims)
                if path=='smoke/' and w<=390:
                    formula=page.locator('.landau-formula').nth(1)
                    scroll=formula.evaluate('(x)=>({client:x.clientWidth,scroll:x.scrollWidth,overflow:getComputedStyle(x).overflowX})')
                    assert scroll['scroll']>scroll['client'] and scroll['overflow'] in ('auto','scroll'),scroll
                    formula.evaluate('(x)=>x.scrollLeft=x.scrollWidth')
                    assert formula.evaluate('(x)=>x.scrollLeft')>0
                results['layouts']+=1
                print('layout',w,theme,path,flush=True)
    # Verify an ordinary sidebar link and local navigation at desktop width.
    page.set_viewport_size({'width':1440,'height':900}); go('math/fnd-01/')
    visible=page.locator('aside a[href$="/math/fnd-02/"]:visible').first
    if visible.count()==0: visible=page.locator('nav a[href$="/math/fnd-02/"]:visible').first
    if visible.count(): visible.click(); expect(page.locator('h1')).to_contain_text('FND-02'); results['sidebar_navigation']=True
    else: raise AssertionError('Visible sidebar link to FND-02 not found')
    ctx.close(); browser.close()
assert not results['external_requests'],results['external_requests']
assert not results['page_errors'],results['page_errors']
assert not results['bad_local_responses'],results['bad_local_responses']
print(json.dumps(results,ensure_ascii=False,indent=2))
if args.out: args.out.write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
