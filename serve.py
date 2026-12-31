"""Private Skyline Relay game and attachment server."""
import argparse
import json
import re
from hashlib import sha256
from pathlib import Path

from aiohttp import web

base = Path(__file__).resolve().parent
game = base.parent / 'dist'
package = base.parents[1] / 'shared' / 'Skyline-Relay-24'
downloads = {
    'Skyline-Relay-24.apk': (package / 'Skyline-Relay-debug.apk', 'application/vnd.android.package-archive'),
    'Skyline-Relay-24-Android.zip': (package / 'Skyline-Relay-24-Android.zip', 'application/zip'),
    'Skyline-Field-Guide.pdf': (package / 'output/pdf/Skyline-Field-Guide.pdf', 'application/pdf'),
}
no_cache = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}
game_mount = 'v24/game/'
android_mount = 'v24/android/'
entry = re.compile(r'assets/index-[a-zA-Z0-9_-]+\.(js|css)')
# A network-only scope for the installer. An older root worker treated every
# navigation as the game, even requests for .apk attachments.
installer_worker = """
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
"""
installer_init = """if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/v24/android/sw.js',{updateViaCache:'none'}).catch(()=>{})
}"""


def text_response(content, mime='text/html'):
    return web.Response(text=content, content_type=mime, headers=no_cache)


def installer_html():
    return (base / 'download.html').read_text()


def app_asset(extension):
    # Resolve only the JS and CSS selected by the current production build.
    html = (game / 'index.html').read_text()
    return next(game / item.group() for item in entry.finditer(html) if item[1] == extension)


def installer_entry(extension):
    # A frozen root worker can return an earlier index.html for this page.
    # Its relative module URL still reaches this new directory. Install the
    # download UI in that document without running the old game or loading 3D.
    if extension == 'css':
        return text_response('', 'text/css')
    menu = json.dumps(installer_html())
    return text_response(f"""
const view = new DOMParser().parseFromString({menu},'text/html')
document.documentElement.replaceChildren(view.head,view.body)
{installer_init}
""", 'application/javascript')


def launch_script():
    script = (base / 'boot.js').read_text()
    for ext in ('js', 'css'):
        script = script.replace(ext.upper() + '_PATH', './assets/' + app_asset(ext).name)
    return script


def game_html():
    # Inline the controls so that even a missing game module has a recovery UI.
    head = (game / 'index.html').read_text().split('<script type="module"', 1)[0]
    head = head.replace('<html lang=', '<html data-installer data-standalone lang=', 1)
    return head + """</head><body style="margin:0;background:#0a1424">
<canvas id="screen"></canvas><div hidden id="boot"></div>
""" + (base / 'boot.html').read_text() + '<script>' + launch_script() + '</script></body></html>'


def game_entry(extension, name):
    path = app_asset(extension)
    if extension == 'css':
        return web.FileResponse(path, headers={**no_cache, 'Content-Type': 'text/css'})
    if name != 'assets/' + path.name:
        # A worker may still serve a legacy index on *every* navigation, even
        # under a new path. Its relative script request can recover the page
        # without a redirect, unregistering workers or touching story saves.
        layout = json.dumps((base / 'boot.html').read_text())
        return text_response(f"""
document.documentElement.setAttribute('data-standalone','')
document.documentElement.setAttribute('data-installer','')
document.title='Skyline Relay 24 • The Last Signal'
const oldBoot=document.getElementById('boot')
oldBoot.removeAttribute('style')
oldBoot.hidden=true
oldBoot.textContent=''
document.body.insertAdjacentHTML('beforeend',{layout})
;{launch_script()}
""", 'application/javascript')
    # Serve the engine as built. The scoped link also works under an older
    # worker which treats any root request like a game page.
    body = path.read_text().replace('href="/Skyline-Relay-24.apk"', 'href="./Skyline-Relay-24.apk"')
    result = text_response(body, 'application/javascript')
    result.enable_compression()
    return result


def game_worker(scope):
    # Cache keys must distinguish the launcher revision and directory. A cache
    # built for /v24/game/ cannot satisfy offline requests under /resume/.
    build = (game / 'sw.js').read_text()
    worker = (base / 'browser-worker.js').read_text()
    revision = sha256((build + worker + game_html()).encode()).hexdigest()[:12]
    prefix = 'skyline-' if not scope else 'relay-' + scope.replace('/', '-')
    pages = build.splitlines()[1]
    return '\n'.join((
        'const prefix=' + json.dumps(prefix),
        'const key=' + json.dumps(prefix + revision),
        pages,
        "pages.push('./cover.jpg')",
        worker,
    ))


async def deliver(request):
    raw = request.path.lstrip('/')
    # Maintain bookmarks and worker update URLs from the previous release.
    mounts = ('open/', game_mount, 'v23/game/', 'v22/game/', 'v21/game/', 'v20/game/', 'v19/game/', 'v18/game/', 'v17/game/', 'v16/game/', 'v15/game/', 'v14/game/', 'v13/game/', 'resume/', android_mount, 'v23/android/', 'v22/android/', 'v21/android/', 'v20/android/', 'v19/android/', 'v18/android/', 'v17/android/', 'v16/android/', 'v15/android/', 'v14/android/', 'v13/android/')
    scope = next((mount for mount in mounts if raw.startswith(mount)), '')
    android = scope.endswith('android/')
    name = raw[len(scope):]
    name = re.sub(r'^Skyline-Relay-(?:1[3-9]|2[0123])(?=\.apk$|-Android\.zip$)', 'Skyline-Relay-24', name)
    if name in downloads:
        file, kind = downloads[name]
        return web.FileResponse(file, headers={
            **no_cache, 'Content-Type': kind, 'Content-Disposition': f'attachment; filename="{name}"',
        })
    if android:
        if name in ('', 'index.html', 'get.html'):
            return text_response(installer_html())
        if name == 'sw.js':
            return text_response(installer_worker, 'application/javascript')
        m = entry.fullmatch(name)
        if m:
            return installer_entry(m[1])
        if name == 'manifest.webmanifest':
            return text_response('{"name":"Skyline Relay 24 for Android","start_url":"./get.html"}',
                                 'application/manifest+json')
    m = entry.fullmatch(name)
    if m:
        return game_entry(m[1], name)
    if name in ('download', 'download/', 'download.html'):
        return text_response(installer_html())
    if name in ('', 'index.html', 'play-13', 'play-14', 'play-15', 'play-16', 'play-17', 'play-18', 'play-19', 'play-20', 'play-21', 'play-22', 'play-23', 'play-24'):
        return text_response(game_html())
    if name == 'sw.js':
        return text_response(game_worker(scope), 'application/javascript')
    if name == 'cover.jpg':
        return web.FileResponse(base / name)
    file = (game / name).resolve()
    if not file.is_relative_to(game.resolve()) or not file.is_file():
        raise web.HTTPNotFound()
    return web.FileResponse(file)


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--port', type=int, default=3000)
    args.add_argument('--game', type=Path, default=game)
    args.add_argument('--host', default='0.0.0.0')
    a = args.parse_args()
    game = a.game.resolve()
    assert (game / 'index.html').is_file()
    assert all(p[0].is_file() for p in downloads.values())
    app = web.Application()
    app.router.add_get('/{path:.*}', deliver)
    web.run_app(app, host=a.host, port=a.port, access_log=None)
