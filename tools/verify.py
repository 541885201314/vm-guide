"""Run the built site under its production headers, in an isolated Chromium context."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import cv2
import numpy as np
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
WWW = ROOT / 'public'
OUT = ROOT / 'output'
SHOTS = OUT / 'playwright'
SHOTS.mkdir(parents=True, exist_ok=True)
(OUT/'checks').mkdir(exist_ok=True)
config = json.loads((ROOT/'project-config.json').read_text(encoding='utf-8'))
URL = config['shop']
HEADERS = [line.strip().split(': ',1) for line in (WWW/'_headers').read_text(encoding='utf-8').splitlines() if line.startswith('  ')]
SIZES = [(320,568), (360,640), (375,667), (390,844), (412,915), (430,932), (555,744), (556,768), (768,1024), (800,960), (801,768), (945,800), (946,760), (1024,768), (1280,720), (1440,900), (1920,1080),
         (480,320), (568,320), (667,375), (740,360), (800,375), (844,390), (915,412), (1024,500)]
errors = []
report = {'viewports':[], 'checks':[]}

class Local(SimpleHTTPRequestHandler):
    def end_headers(self):
        for k,v in HEADERS:
            self.send_header(k,v)
        super().end_headers()
    def log_message(self, *args):
        pass


def record(name):
    print('PASS', name, flush=True)
    report['checks'].append(name)


def check_qr(data):
    frame = cv2.imdecode(np.frombuffer(data,np.uint8),cv2.IMREAD_COLOR)
    value,_,_=cv2.QRCodeDetector().detectAndDecode(frame)
    assert value==URL, 'QR mismatch'


def page_for(browser, location, mode='success', mobile=False, js=True, reduced=True):
    context=browser.new_context(locale='zh-CN', reduced_motion='reduce' if reduced else 'no-preference',
        java_script_enabled=js, is_mobile=mobile, has_touch=mobile, device_scale_factor=1,
        viewport={'width':390 if mobile else 1440,'height':844 if mobile else 900},
        accept_downloads=False, service_workers='block')
    # Mock writes, never read or alter the desktop clipboard. Deny both APIs for the fallback test.
    if js:
        context.add_init_script("window.mode="+json.dumps(mode)+";"+''' 
          window.writes = [];
          Object.defineProperty(navigator, 'clipboard', {configurable:true, value: {
            writeText: async text => {
              if (mode !== 'success') throw new DOMException('NotAllowedError');
              window.writes.push(text);
            }
          }});
          document.execCommand = cmd => {
            if (cmd!=='copy' || mode!=='legacy') return false;
            window.writes.push(window.getSelection().toString()); return true;
          };
        ''')
    page=context.new_page()
    page.set_default_timeout(5000)
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.on('console', lambda msg:errors.append(msg.text[:200]) if msg.type=='error' else None)
    page.on('response', lambda r:errors.append('HTTP '+str(r.status)) if r.status>=400 else None)
    result=page.goto(location,wait_until='load')
    if location.startswith('http'): assert result.ok
    assert '定制虚拟机' in page.locator('body').aria_snapshot()
    return page


def run(browser,base):
    report['engine']='Chromium '+browser.version
    check_qr((WWW/'shop.png').read_bytes())
    p=page_for(browser,base)
    expect(p.locator('#url')).to_have_text(URL)
    assert p.locator('.visit').evaluate_all('aa => aa.map(a=>a.href)') == [URL]*3
    assert all(x in p.locator('main').inner_text() for x in ['永久售后','永久使用','永久更新',config['price'],'粘贴到浏览器打开'])
    expect(p.locator('article')).to_have_count(4)
    for w,h in SIZES:
        p.set_viewport_size({'width':w,'height':h})
        info=p.evaluate('''() => {
            const q=s=>document.querySelector(s); const box=s=>q(s).getBoundingClientRect();
            const btn=box('.bar button'), link=box('#url');
            return {width:innerWidth, height:innerHeight, scrollWidth:document.documentElement.scrollWidth,
              buttonBottom: Math.ceil(btn.bottom), lineCount: Math.round(link.height/parseFloat(getComputedStyle(q('#url')).lineHeight)),
              hit:document.elementFromPoint(btn.x+btn.width/2, btn.y+btn.height/2)?.closest('button')===q('.bar button'),
              art:box('.lid-float').width>160, img:[...document.images].every(i=>i.naturalWidth>0),
              overflow:[...document.querySelectorAll('h1,h2,h3,summary,.perks,.instructions,.address,.tool,.brand')].filter(e=>e.scrollWidth>e.clientWidth+1 && e.clientWidth).map(e=>e.className || e.tagName)};
        }''')
        assert info['scrollWidth']==w and info['buttonBottom']<=h and info['hit'] and info['img'] and info['art'] and not info['overflow'],info
        report['viewports'].append(info)
        if w in (1440,390):
            p.screenshot(path=SHOTS/('desktop.png' if w==1440 else 'mobile.png'), full_page=True)
    record(f'{len(SIZES)} viewports, first-screen button, assets, price, entitlements and links')
    p.set_viewport_size({'width':1440,'height':900})
    p.get_by_role('link',name='扫码进店').click()
    expect(p.get_by_role('dialog')).to_be_visible()
    check_qr(p.locator('.qr-image').screenshot())
    p.keyboard.press('Escape')
    expect(p.get_by_role('dialog')).to_be_hidden()
    expect(p.locator('.qr-link')).to_be_focused()
    record('Source QR and on-screen QR decode to exact URL, Escape closes and restores focus')
    expect(p.locator('.lid-float')).to_have_css('animation-play-state','paused')
    p.locator('.motion').click()
    expect(p.locator('.lid-float')).to_have_css('animation-play-state','running')
    p.locator('.motion').click()
    expect(p.locator('.lid-float')).to_have_css('animation-play-state','paused')
    record('Reduced motion, play and pause')
    p.locator('.bar button').focus()
    p.keyboard.press('Enter')
    expect(p.locator('.bar button')).to_have_text('已复制')
    assert p.evaluate('writes')==[URL]
    expect(p.locator('.toast')).to_contain_text('浏览器地址栏')
    p.get_by_role('link',name='常见问题',exact=True).click()
    expect(p).to_have_url(base+'#faq')
    expect(p.locator('details')).to_have_count(5)
    for item in p.locator('details').all():
        item.locator('summary').click()
        expect(item.locator('p')).to_be_visible()
        item.locator('summary').click()
        expect(item.locator('p')).to_be_hidden()
    record('Keyboard copy payload and success message; navigation and 5 disclosures')
    p.context.close()
    p=page_for(browser,base)
    p.set_viewport_size({'width':375,'height':667})
    reached=[]
    for _ in range(22):
        p.keyboard.press('Tab')
        p.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))')
        result=p.evaluate('''() => {
            const el=document.activeElement;
            if(el.tagName !== 'SUMMARY') return null;
            const r=el.getBoundingClientRect();
            return [el.innerText,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el];
        }''')
        if result:
            assert result[1], ('keyboard focus hidden by overlay:', result[0])
            reached.append(result[0])
            if len(reached)==5: break
    assert len(set(reached))==5
    record('375x667: keyboard focus visible for all 5 FAQ items')
    p.context.close()
    p=page_for(browser,base,mobile=True,reduced=False)
    expect(p.locator('.lid-float')).to_have_css('animation-play-state','running')
    p.locator('.bar button').tap()
    expect(p.locator('.bar button')).to_have_text('已复制')
    p.evaluate('scrollTo({top:document.body.scrollHeight,behavior:"instant"})')
    expect(p.locator('.dock button')).to_be_visible()
    p.locator('.dock button').tap()
    p.wait_for_function('writes.length===2')
    assert p.evaluate('writes')==[URL,URL]
    record('Emulated phone tap and floating copy bar, both exact URL')
    p.context.close()
    p=page_for(browser,base,'legacy')
    p.locator('.bar button').click()
    expect(p.locator('.bar button')).to_have_text('已复制')
    assert p.evaluate('writes') == [URL]
    p.context.close()
    p=page_for(browser,base,'deny',mobile=True)
    p.evaluate('scrollTo(0,document.body.scrollHeight)')
    p.locator('.dock button').tap()
    expect(p.locator('#manual')).to_be_visible()
    expect(p.locator('#url')).to_be_in_viewport()
    expect(p.locator('.bar button')).to_have_text('一键复制')
    assert p.evaluate('getSelection().toString()')==URL and p.evaluate('writes')==[]
    p.context.close()
    record('Mocked legacy copy and both APIs denied: correct selection without false success')
    p=page_for(browser,base,mobile=True,js=False)
    expect(p.locator('#url')).to_have_text(URL)
    expect(p.locator('.bar button')).to_be_hidden()
    expect(p.locator('.instructions a')).to_have_attribute('href',URL)
    p.context.close()
    p=page_for(browser,(OUT/'店铺导航页.html').as_uri())
    p.locator('.bar button').click()
    assert p.evaluate('writes')==[URL]
    p.locator('.qr-link').click()
    check_qr(p.locator('.qr-image').screenshot())
    p.context.close()
    record('No-script URL and direct link; offline HTML copy payload and QR')
    assert not errors, errors[:4]
    record('No runtime, resource or policy errors in tested pages')

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=str(WWW))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as driver:
                browser=driver.chromium.launch(headless=True)
                try: run(browser,'http://127.0.0.1:'+str(server.server_port)+'/')
                finally: browser.close()
        finally: server.shutdown()
    (OUT/'checks/browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print('All checks passed. Clipboard APIs mocked; no checkout performed.')
