"""Chromium integration via actual directory JS and local simulated requests, no network."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HOST = 'https://opbrbase.web.app'
PAGE = '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' \
       '<link rel="stylesheet" href="/opbr-site-players.css">' \
       '<button data-site-players><span></span></button>' \
       '<script>window.mode=new URLSearchParams(location.search).get("mode");' \
       'window.OPBRPlayerConfig={projectId:"opbrbase",accountSite:location.origin};' \
       'window.OPBRVisitorView={enabled:()=>mode==="visitor"};' \
       'window.OPBRAccountAPI={local:true,session:()=>mode==="guest"?null:{id:mode},' \
       'identity:async()=>({id:mode,token:"test-"+mode})};' \
       'window.OPBRMailAPI={owner:async()=>["owner","missing","slow","zero"].includes(mode)};' \
       '</script><script src="/opbr-site-players-data.js"></script><script src="/opbr-site-players.js"></script>'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("OPBR_CHROMIUM"), headless=True, args=['--no-sandbox'])
    for width, mode, expect in (
        (390, "owner", "Всего зарегистрировано: 42"),
        (1280, "zero", "Всего зарегистрировано: 0"),
        (390, "missing", "Всего зарегистрировано: данные пока недоступны."),
        (390, "guest", None), (1280, "other", None), (390, "visitor", None),
    ):
        ctx = b.new_context(viewport={"width": width, "height": 820}, is_mobile=width == 390,
                            has_touch=width == 390, service_workers="block")
        page = ctx.new_page()
        page.on('pageerror', lambda e: print('PAGEERROR', e))
        requests = []
        def routes(route):
            url = route.request.url
            if url.startswith(HOST + '/opbr-site-players'):
                path = ROOT / url.split('/')[-1]
                route.fulfill(path=path, content_type='text/css; charset=utf-8' if path.suffix=='.css' else 'text/javascript; charset=utf-8')
            elif url.startswith(HOST + '/?'):
                route.fulfill(content_type='text/html', body=PAGE)
            elif '/site_owner_metrics/registered' in url:
                requests.append(route.request.headers.get('authorization'))
                if mode == 'missing':
                    route.fulfill(status=404, json={})
                else:
                    route.fulfill(json={'fields': {
                        'total': {'integerValue': '0' if mode == 'zero' else '42'},
                        'updatedAt': {'timestampValue': '2026-12-20T17:55:00Z'}
                    }})
            elif url.startswith('https://firestore.googleapis.com/') and url.endswith(':runQuery'):
                route.fulfill(json=[])
            else:
                route.abort()
        ctx.route('**/*', routes)
        page.goto(HOST + '/?mode=' + mode)
        page.get_by_role('button', name='На сайте').click()
        page.get_by_text('Публичные профили пока не найдены.').wait_for()
        metric = page.locator('.opbr-site-registered-total')
        if expect:
            metric.wait_for()
            assert expect in metric.inner_text()
            assert requests == ['Bearer test-' + mode]
        else:
            assert not metric.is_visible()
            assert not requests
        if mode == 'owner':
            page.evaluate("document.documentElement.lang='en'")
            page.get_by_text('Total registered: 42').wait_for()
            page.evaluate("window.dispatchEvent(new Event('opbr:community-auth'))")
            assert not metric.is_visible()
        print('PASS', width, mode)
        ctx.close()
    b.close()
