"""Browser tests for the committee kit site. Run: python3 test_site.py [base_url]"""
import sys, io, json, zipfile, subprocess, time, os, urllib.request
from playwright.sync_api import sync_playwright

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://127.0.0.1:8765"
AXE = open(os.environ.get("AXE_JS", "node_modules/axe-core/axe.min.js")).read()
SHOTS = os.path.join(SITE, "tests", "shots"); os.makedirs(SHOTS, exist_ok=True)
results = []

def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (("  -> " + str(detail)) if detail and not ok else ""))

def edit(page):
    if page.locator("#change").count() and page.is_visible("#change"): page.click("#change")

def chip(page, name, value):
    page.click(f'label.chip:has(input[name="q-{name}"][value="{value}"])')

def no_overflow(page):
    return page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")

def axe(page, label):
    page.add_script_tag(content=AXE)
    r = page.evaluate("axe.run(document, {resultTypes:['violations']}).then(r => r.violations.map(v => ({id:v.id, impact:v.impact, n:v.nodes.length, t:v.nodes[0].target})))")
    bad = [v for v in r if v["impact"] in ("serious", "critical")]
    check(f"{label}: no serious accessibility violations", not bad, bad)
    minor = [v["id"] for v in r if v["impact"] not in ("serious", "critical")]
    if minor: print("   minor:", minor)

def run(viewport, tag, scheme="light"):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = b.new_context(viewport=viewport, color_scheme=scheme, accept_downloads=True,
                            permissions=["clipboard-read", "clipboard-write"], device_scale_factor=2 if viewport["width"] < 500 else 1)
        page = ctx.new_page()
        errors, failed = [], []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("requestfailed", lambda r: failed.append(r.url) if BASE in r.url else None)
        page.on("response", lambda r: failed.append(f"{r.status} {r.url}") if (BASE in r.url and r.status >= 400) else None)

        page.goto(BASE + "/index.html"); page.wait_for_load_state("networkidle")
        check(f"{tag}: guide loads with 15 steps", page.locator(".step").count() == 15)
        check(f"{tag}: counter starts at 0 of 12", page.inner_text("#count") == "0 of 15 done")
        check(f"{tag}: only step 1 is open at start", page.locator(".step.is-open").count() == 1 and "is-open" in page.get_attribute("#step-1", "class"))
        check(f"{tag}: no sideways scroll on guide", no_overflow(page))
        page.screenshot(path=f"{SHOTS}/{tag}-guide-top.png")
        page.locator("#questions").screenshot(path=f"{SHOTS}/{tag}-questions.png")

        page.locator(".hero").screenshot(path=f"{SHOTS}/{tag}-hero.png")
        page.locator("#what-is").screenshot(path=f"{SHOTS}/{tag}-whatis.png")
        check(f"{tag}: page opens by saying what it is", "helper" in page.inner_text("h1").lower() and page.is_visible("#what-is") and page.locator(".verbs .card3").count() == 4 and "Nothing gets missed" in page.inner_text("#what-is") and "Everything is shared" in page.inner_text("#what-is") and page.locator("#what .life li").count() == 6)

        # the questions, one at a time
        check(f"{tag}: one question shows at a time", page.locator("#questions fieldset:visible").count() == 1 and page.inner_text("#q-progress") == "Question 1 of 6")
        check(f"{tag}: Back is off on the first question", page.is_disabled("#q-back"))
        chip(page, "role", "secretary"); page.wait_for_timeout(600)
        check(f"{tag}: picking an answer moves to question 2", page.inner_text("#q-progress") == "Question 2 of 6" and page.is_visible('input[name="q-agreed"] + span'))
        page.click("#q-back")
        check(f"{tag}: Back returns to question 1 with the answer kept", page.inner_text("#q-progress") == "Question 1 of 6" and page.is_checked('input[name="q-role"][value="secretary"]'))
        chip(page, "role", "all"); page.wait_for_timeout(600)
        chip(page, "agreed", "no"); page.wait_for_timeout(600)
        check(f"{tag}: question 3 can be skipped", page.inner_text("#q-next") == "Skip this question")
        page.click("#q-next")
        chip(page, "mail", "mspersonal"); page.wait_for_timeout(600)
        chip(page, "seats", "2"); page.wait_for_timeout(600)
        check(f"{tag}: last question offers the plan", page.inner_text("#q-next") == "Show my plan")
        chip(page, "hasclaude", "no"); page.wait_for_timeout(600)
        plan = page.inner_text("#plan")
        check(f"{tag}: the plan appears and reads back the answers", page.is_visible("#plan") and "doing this together" in plan and "has not agreed yet" in plan and "£432" in plan and "copy and paste emails" in plan, plan)
        check(f"{tag}: the plan's button names the next step", page.inner_text("#plan-go") == "Go to step 1")
        check(f"{tag}: a stop sign shows until the committee agrees", page.is_visible(".gate"))
        page.locator("#questions").screenshot(path=f"{SHOTS}/{tag}-plan.png")
        page.click("#plan-go")
        check(f"{tag}: the plan's button jumps to step 1", page.evaluate("document.activeElement.getAttribute('aria-controls')") == "step-1-panel")
        page.click("#change")
        check(f"{tag}: 'Change my answers' shows all 6 questions", page.locator("#questions fieldset:visible").count() == 6)

        # done -> next
        page.click("#step-1 .done-btn")
        check(f"{tag}: ticking step 1 moves the counter", page.inner_text("#count") == "1 of 15 done")
        check(f"{tag}: step 2 opens after step 1", "is-open" in page.get_attribute("#step-2", "class") and "is-open" not in page.get_attribute("#step-1", "class"))
        check(f"{tag}: focus moves to step 2 heading", page.evaluate("document.activeElement.getAttribute('aria-controls')") == "step-2-panel")
        page.reload(); page.wait_for_load_state("networkidle"); edit(page)
        check(f"{tag}: tick survives a reload", page.inner_text("#count") == "1 of 15 done" and "is-done" in page.get_attribute("#step-1", "class"))

        # undo
        page.click("#step-1 .head"); page.click("#step-1 .done-btn")
        check(f"{tag}: a step can be un-ticked", page.inner_text("#count") == "0 of 15 done")
        page.click("#step-1 .done-btn")

        # role filter
        page.click('label.chip:has(input[name="q-role"][value="secretary"])')
        vis = page.locator(".step:visible").count()
        check(f"{tag}: secretary view shows 7 steps", vis == 7, vis)
        check(f"{tag}: secretary counter is out of 7", page.inner_text("#count") == "0 of 7 done", page.inner_text("#count"))
        check(f"{tag}: empty phases are hidden", page.locator(".phase:visible").count() == 1)
        page.click('label.chip:has(input[name="q-role"][value="owner"])')
        check(f"{tag}: chair and owner view shows 8 steps", page.locator(".step:visible").count() == 8)
        page.reload(); page.wait_for_load_state("networkidle"); edit(page)
        check(f"{tag}: chosen view survives a reload", page.is_checked('input[name="q-role"][value="owner"]'))
        page.click('label.chip:has(input[name="q-role"][value="all"])')

        # keyboard
        page.focus("#step-3 .head"); page.keyboard.press("Enter")
        check(f"{tag}: Enter opens a step from the keyboard", page.get_attribute("#step-3 .head", "aria-expanded") == "true")
        page.keyboard.press("Enter")
        check(f"{tag}: Enter closes it again", page.get_attribute("#step-3 .head", "aria-expanded") == "false")

        # copy
        page.click("#step-14 .head")
        page.click("#step-14 [data-copy]")
        check(f"{tag}: copy puts the phrase on the clipboard", page.evaluate("navigator.clipboard.readText()") == "Set up our branch")
        check(f"{tag}: copy button confirms", page.inner_text("#step-14 [data-copy]") == "Copied")

        # download
        page.click("#step-8 .head")
        with page.expect_download() as d:
            page.click("#step-8 a.btn")
        path = d.value.path()
        z = zipfile.ZipFile(path); names = z.namelist()
        check(f"{tag}: kit downloads as committee-kit.plugin", d.value.suggested_filename == "committee-kit.plugin")
        check(f"{tag}: kit is a valid zip with manifest and 11 routines", z.testzip() is None and ".claude-plugin/plugin.json" in names and sum(n.endswith("SKILL.md") for n in names) == 11, names)
        check(f"{tag}: manifest names the kit", json.loads(z.read(".claude-plugin/plugin.json"))["name"] == "committee-kit")

        # examples
        check(f"{tag}: the first example is the catch-up", "Needs an answer" in page.inner_text("#demo-0") and page.is_visible("#demo-0"))
        page.click("#tab-2")
        check(f"{tag}: example tabs switch", page.is_visible("#demo-2") and not page.is_visible("#demo-0"))
        page.focus("#tab-2"); page.keyboard.press("ArrowLeft")
        check(f"{tag}: arrow keys move between example tabs", page.get_attribute("#tab-1", "aria-selected") == "true")

        # cost
        check(f"{tag}: cost starts at £432 a year for 2 seats", page.inner_text("#per-year") == "£432")
        check(f"{tag}: cannot go below 2 seats", page.is_disabled("#seat-less"))
        page.click("#seat-more")
        check(f"{tag}: 3 seats yearly is £648", page.inner_text("#per-year") == "£648" and page.inner_text("#per-month") == "£54")
        page.check("input[value=monthly]")
        check(f"{tag}: 3 seats monthly is £810 a year, £67.50 a month", page.inner_text("#per-year") == "£810" and page.inner_text("#per-month") == "£67.50", page.inner_text("#per-year") + " " + page.inner_text("#per-month"))

        # the 5 questions
        check(f"{tag}: step 9 asks for an answer before question 3 is answered", page.locator("#step-12 [data-if-none]").get_attribute("hidden") is None)
        page.click('label.chip:has(input[name="q-storage"][value="drive"])')
        page.click("#step-12 .head")
        check(f"{tag}: answering Google Drive tailors step 9", page.is_visible('#step-12 [data-if="storage=drive"]') and not page.is_visible('#step-12 [data-if="storage=local"]') and not page.is_visible("#step-12 [data-if-none]"))
        page.click('label.chip:has(input[name="q-storage"][value="local"])')
        check(f"{tag}: two storage answers show both sets of advice", page.is_visible('#step-12 [data-if="storage=drive"]') and page.is_visible('#step-12 [data-if="storage=local"]'))
        check(f"{tag}: summary reflects the answers", "Google Drive and laptops and emails" in page.inner_text("#summary"))
        page.click('label.chip:has(input[name="q-seats"][value="4"])')
        check(f"{tag}: 4 people sets the cost to 4 seats", page.inner_text("#seats") == "4" and page.inner_text("#per-year") == "£1,080", page.inner_text("#per-year"))
        check(f"{tag}: step 4 tells the owner to choose 4 seats", "Choose 4 standard seats" in page.text_content("#step-5"))
        page.click('label.chip:has(input[name="q-hasclaude"][value="yes"])')
        page.click("#step-4 .head")
        check(f"{tag}: owner already on Claude gets the keep-separate advice", page.is_visible('#step-4 [data-if="hasclaude=yes"]'))
        page.click("#step-1 .done-btn") if "is-open" in page.get_attribute("#step-1", "class") else (page.click("#step-1 .head"), page.click("#step-1 .done-btn"))
        page.click('label.chip:has(input[name="q-agreed"][value="yes"])')
        check(f"{tag}: the stop sign goes once the committee has agreed", not page.is_visible(".gate"))
        check(f"{tag}: committee already agreed ticks step 1", "is-done" in page.get_attribute("#step-1", "class") and page.inner_text("#count") == "1 of 15 done")
        page.click('label.chip:has(input[name="q-agreed"][value="no"])')
        check(f"{tag}: changing that answer back un-ticks it", page.inner_text("#count") == "0 of 15 done")
        page.click('label.chip:has(input[name="q-agreed"][value="yes"])')
        page.reload(); page.wait_for_load_state("networkidle"); edit(page)
        check(f"{tag}: answers survive a reload", page.is_checked('input[name="q-storage"][value="drive"]') and page.inner_text("#seats") == "4" and "Google Drive" in page.inner_text("#summary") and "4 people" in page.text_content("#plan-list"))

        check(f"{tag}: connections and standing jobs are explained", page.locator(".conn > li").count() == 6 and page.locator("#agents .life li").count() == 6 and "Google Drive" in page.inner_text("#connect"))
        check(f"{tag}: Outlook answer says it cannot be connected", "cannot be connected" in page.text_content('#step-12 [data-if="mail=mspersonal"]') and page.locator('#step-12 [data-if="mail=mspersonal"]').get_attribute("hidden") is None)
        chip(page, "mail", "gmail")
        page.click("#step-7 .head")
        check(f"{tag}: Gmail and Google Drive answers tell the owner what to switch on", page.is_visible('#step-7 [data-if="mail=gmail"]') and page.is_visible('#step-7 [data-if="storage=drive"]') and page.locator('#step-12 [data-if="mail=mspersonal"]').get_attribute("hidden") is not None)
        page.click("#step-7 .head")
        page.locator("#connect").screenshot(path=f"{SHOTS}/{tag}-connect.png")
        page.click('#connect a[href="#step-12"] >> nth=0')
        check(f"{tag}: a 'set up in step 9' link opens step 9", "is-open" in page.get_attribute("#step-12", "class") and page.is_visible("#step-12-panel"))

        page.click("#step-4 .head")
        reg = page.inner_text("#step-4-panel")
        check(f"{tag}: registering is spelled out click by click", "claude.ai/login" in reg and "Continue with email" in reg and "6-digit code" in reg and "pcuk.org" in reg, reg[:200])
        check(f"{tag}: the guide covers paying, inviting, accepting and installing", all(k in page.text_content("#steps") for k in ["Choose the Team plan and pay", "Add member", "Accept the invitation and sign in", "claude.com/download", "Claude by Anthropic"]))
        page.click("#step-4 .head")

        # finish everything
        page.click("#reset"); page.click("#reset-no")
        check(f"{tag}: 'No' keeps the ticks", page.inner_text("#count") == "1 of 15 done")
        for i in range(2, 16):
            if "is-open" not in page.get_attribute(f"#step-{i}", "class"): page.click(f"#step-{i} .head")
            page.click(f"#step-{i} .done-btn")
        check(f"{tag}: all 15 done shows the finish banner", page.is_visible("#finish") and page.inner_text("#count") == "15 of 15 done")
        page.screenshot(path=f"{SHOTS}/{tag}-guide-finished.png")
        page.click("#reset"); page.click("#reset-yes")
        check(f"{tag}: start again clears everything", page.inner_text("#count") == "0 of 15 done" and not page.is_visible("#finish"))

        check(f"{tag}: tap targets are at least 36px tall", page.evaluate("[...document.querySelectorAll('.btn, .chip span, .stepper button, .tabs button')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 35.5).length") == 0)
        check(f"{tag}: still no sideways scroll after use", no_overflow(page))
        axe(page, f"{tag} guide")
        page.screenshot(path=f"{SHOTS}/{tag}-guide-full.png", full_page=True)

        # print view of cheat sheet
        page.emulate_media(media="print"); page.evaluate("document.body.classList.add('print-cheat')")
        check(f"{tag}: print view keeps the phrase list and the rules, drops the steps", page.is_visible("#say") and page.is_visible("#rules") and not page.is_visible("#step-1") and not page.is_visible("#cost"))
        page.emulate_media(media="screen")

        # proposal
        page.goto(BASE + "/proposal.html"); page.wait_for_load_state("networkidle")
        page.fill("#i-branch", "Example Vale Branch"); page.fill("#i-who", "Jo Smith, Branch Secretary"); page.fill("#i-start", "2027-01-11"); page.fill("#i-review", "2027-04-06")
        txt = page.text_content(".sheet")
        check(f"{tag}: proposal fills in the branch, name and dates", "Example Vale Branch" in txt and "Jo Smith, Branch Secretary" in txt and "Monday 11 January 2027" in txt and "Tuesday 6 April 2027" in txt)
        check(f"{tag}: unfilled field still shows its gap", "[date]" in txt)
        page.reload(); page.wait_for_load_state("networkidle"); edit(page)
        check(f"{tag}: proposal details survive a reload", "Example Vale Branch" in page.text_content(".sheet") and page.input_value("#i-branch") == "Example Vale Branch")
        check(f"{tag}: no sideways scroll on proposal", no_overflow(page))
        axe(page, f"{tag} proposal")
        page.screenshot(path=f"{SHOTS}/{tag}-proposal.png", full_page=True)
        page.emulate_media(media="print")
        check(f"{tag}: printed proposal hides the form and buttons", not page.is_visible("form") and not page.is_visible("#print") and page.is_visible(".sheet"))
        if viewport["width"] > 1000 and scheme == "light":
            page.pdf(path=f"{SHOTS}/proposal.pdf", format="A4", margin={"top": "15mm", "bottom": "15mm", "left": "15mm", "right": "15mm"})
            import re
            pages = len(re.findall(rb"/Type\s*/Page[^s]", open(f"{SHOTS}/proposal.pdf", "rb").read()))
            check(f"{tag}: proposal prints on at most 2 A4 pages", pages <= 2, pages)

        errors = [e for e in errors if "XMLHttpRequest" not in e and e != "Failed to load resource: net::ERR_FAILED"]  # axe-core fetching the font stylesheet
        check(f"{tag}: no console errors", not errors, errors)
        check(f"{tag}: no failed requests", not failed, failed)
        b.close()

def no_js():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        page = b.new_context(java_script_enabled=False, viewport={"width": 390, "height": 844}).new_page()
        page.goto(BASE + "/index.html")
        check("no-js: every step's instructions are readable without JavaScript", page.locator(".panel:visible").count() == 15)
        b.close()

def links():
    import re
    for f in ("index.html", "proposal.html"):
        t = open(f"{SITE}/{f}").read()
        for href in set(re.findall(r'(?:href|src)="([^"#]+)"', t)):
            if href.startswith(("http", "data:")): continue
            check(f"links: {f} -> {href} exists", os.path.exists(os.path.join(SITE, href.split("?")[0])))

if __name__ == "__main__":
    srv = None
    if "127.0.0.1" in BASE:
        srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"], cwd=SITE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(1)
    try:
        run({"width": 390, "height": 844}, "phone")
        run({"width": 1280, "height": 900}, "desktop")
        run({"width": 360, "height": 740}, "small-dark", scheme="dark")
        no_js(); links()
    finally:
        if srv: srv.terminate()
    bad = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(bad)} of {len(results)} checks passed")
    sys.exit(1 if bad else 0)
