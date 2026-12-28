"""P07 smoke only; no personal progress and no fake origin."""
import json, os, re, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
ORIGIN="http://127.0.0.1:4321"
BASE=os.environ.get("LANDAU_BASE","/")
URL=ORIGIN+BASE
registry=json.loads((ROOT/"docs/curriculum/registry.json").read_text())
route_index=json.loads((ROOT/"docs/curriculum/P04-routes.json").read_text())
def check(ok,msg):
    if not ok: raise AssertionError(msg)
with (ROOT/"apps/web").joinpath("dist/index.html").open("rb") as f:
    check(b"<html" in f.read(),"missing built HTML")
with subprocess.Popen(["npm","run","preview"],cwd=ROOT,start_new_session=True,
                      stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT) as proc:
    try:
        for i in range(60):
            try:
                with urllib.request.urlopen(URL,timeout=1) as r:
                    if r.status==200: break
            except OSError: pass
            if proc.poll() is not None: raise RuntimeError("preview terminated")
            time.sleep(.5)
        else: raise RuntimeError("preview unavailable")
        # HTTP fetch each actual chapter; static dist existence alone is not sufficient.
        for row in registry["chapters"]:
            with urllib.request.urlopen(URL+"math/"+row[0].lower()+"/",timeout=10) as r:
                check(r.status==200 and "Статус: запланировано." in r.read().decode(),"chapter "+row[0])
        print("P07_HTTP_CHAPTERS=436",flush=True)
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            ctx=browser.new_context()
            errors=[];blocked=[];bad=[]
            def intercept(route):
                u=route.request.url
                if u.startswith(ORIGIN+"/") or u.startswith(("data:","blob:")):
                    route.continue_()
                else:
                    blocked.append(u.split("?")[0])
                    route.abort()
            ctx.route("**/*",intercept)
            page=ctx.new_page()
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.on("response",lambda r: bad.append((r.status,r.url)) if r.status>=400 else None)
            n=0
            for width in [320,390,768,1024,1440]:
                page.set_viewport_size({"width":width,"height":900})
                for path in ["","math/","math/fnd-01/","math/ten-12/","math/dt-18/","routes/","smoke/"]:
                    r=page.goto(URL+path,wait_until="load")
                    check(r and r.ok,"route "+path)
                    page.locator("h1").first.wait_for()
                    page.evaluate("document.fonts.ready")
                    check(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),f"global overflow {width} {path}")
                    n+=1
            page.set_viewport_size({"width":1280,"height":900})
            page.goto(URL+"smoke/",wait_until="load")
            expect(page.locator(".katex math").first).to_be_attached()
            button=page.get_by_role("button",name=re.compile("Тест интерактивности"))
            expect(button).to_have_text("Тест интерактивности: 0")
            button.click()
            expect(button).to_have_text("Тест интерактивности: 1")
            # Switch using the real theme selector, if present; never set synthetic theme flags.
            select=page.locator("starlight-theme-select select").first
            if not select.count():
                select=page.locator("select").filter(has=page.locator("option[value='dark']")).first
            expect(select).to_be_attached()
            for theme in ["light","dark"]:
                select.select_option(theme)
                expect(page.locator("html")).to_have_attribute("data-theme",theme)
                check(page.locator("h1").first.evaluate("(el)=>getComputedStyle(el).backgroundImage")== "none","heading gradient "+theme)
            page.goto(URL+"routes/",wait_until="load")
            picker=page.locator("#p07-route")
            expect(picker.locator("option")).to_have_count(12)
            for route in route_index["routes"]:
                picker.select_option(route["id"])
                expect(page.get_by_text(str(route["chapters"])+" глав.",exact=False).first).to_be_visible()
            # Actual Pagefind UI with external requests blocked.
            page.goto(URL,wait_until="load")
            page.locator("button[data-open-modal]").filter(visible=True).first.click()
            q=page.locator("#starlight__search input").first
            q.fill("Ковариантное дифференцирование тензорных полей")
            expect(page.locator("#starlight__search a[href*='ten-12']").first).to_be_visible(timeout=20000)
            check(not errors,"page errors "+str(errors[:5]))
            check(not bad,"HTTP failures "+str(bad[:5]))
            check(not blocked,"external requests "+str(blocked[:5]))
            print(json.dumps({"P07_BROWSER":"passed","engine":browser.version,"layouts":n,"routeOptions":12,"formula":True,"island":True,"themes":2,"search":True,"externalRequests":len(blocked)},ensure_ascii=False),flush=True)
            ctx.close()
            browser.close()
    finally:
        import signal
        try: os.killpg(proc.pid,signal.SIGTERM)
        except ProcessLookupError: pass
        try: proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            os.killpg(proc.pid,signal.SIGKILL)
