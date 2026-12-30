#!/usr/bin/env python3
"""Kontrola webu: syntaxe PHP, statické sestavení, odkazy a kotvy, vývojový server, pravidla .htaccess.

    python tests/kontrola.py [cesta k php]
"""
import html.parser
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHP = sys.argv[1] if len(sys.argv) > 1 else 'php'
ZAKLAD = '/mriservis-web/'
INI = ['-d', 'error_reporting=E_ALL', '-d', 'display_errors=1']
chyby = []


class Stranka(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.odkazy, self.kotvy = [], set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'):
            self.kotvy.add(a['id'])
        for klic in ('href', 'src'):
            if a.get(klic):
                self.odkazy.append(a[klic])
        for cast in (a.get('srcset') or '').split(','):
            if cast.strip():
                self.odkazy.append(cast.split()[0])


def syntaxe():
    for slozka, podslozky, soubory in os.walk(KOREN):
        podslozky[:] = [p for p in podslozky if p not in ('.git', '_site')]
        for s in soubory:
            if s.endswith('.php'):
                r = subprocess.run([PHP, *INI, '-l', os.path.join(slozka, s)], capture_output=True, text=True)
                if r.returncode != 0:
                    chyby.append(f'syntaxe {s}: {r.stdout}{r.stderr}')


def odkazy(web):
    stranky = {}
    for slozka, _, soubory in os.walk(web):
        for s in soubory:
            if s.endswith('.html'):
                p = Stranka()
                with open(os.path.join(slozka, s), encoding='utf-8') as f:
                    p.feed(f.read())
                stranky[os.path.normpath(os.path.join(slozka, s))] = p
    for soubor, p in stranky.items():
        for odkaz in p.odkazy:
            u = urllib.parse.urlsplit(odkaz)
            if u.scheme or odkaz.startswith('//'):
                continue
            cesta = urllib.parse.unquote(u.path)
            if cesta.startswith('/'):
                if not cesta.startswith(ZAKLAD):
                    chyby.append(f'{os.path.relpath(soubor, web)}: odkaz mimo web {odkaz}')
                    continue
                cil = os.path.join(web, cesta[len(ZAKLAD):])
            elif cesta:
                cil = os.path.join(os.path.dirname(soubor), cesta)
            else:
                cil = soubor
            cil = os.path.normpath(cil)
            if os.path.isdir(cil):
                cil = os.path.join(cil, 'index.html')
            if not os.path.isfile(cil):
                chyby.append(f'{os.path.relpath(soubor, web)}: chybí cíl {odkaz}')
            elif u.fragment and cil in stranky and u.fragment not in stranky[cil].kotvy:
                chyby.append(f'{os.path.relpath(soubor, web)}: chybí kotva {odkaz}')
    return len(stranky)


def sestaveni():
    cil = tempfile.mkdtemp(prefix='mri_')
    try:
        env = dict(os.environ, SITE_URL='https://example.github.io' + ZAKLAD)
        r = subprocess.run([PHP, *INI, os.path.join(KOREN, 'build.php'), cil.replace('\\', '/')],
                           cwd=KOREN, env=env, capture_output=True, text=True, encoding='utf-8')
        if r.returncode != 0:
            chyby.append('sestavení: ' + r.stderr)
            return
        print('sestaveno stránek:', odkazy(cil))
    finally:
        shutil.rmtree(cil, ignore_errors=True)


def server():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        port = s.getsockname()[1]
    p = subprocess.Popen([PHP, *INI, '-S', f'127.0.0.1:{port}', 'router.php'], cwd=KOREN,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1.5)
        cesty = {c: 200 for c in ('/', '/mri-pro/', '/dekujeme/', '/varianta/', '/varianta/sluzby/',
                                  '/varianta/ochrana-osobnich-udaju/', '/varianta-c/', '/robots.txt', '/sitemap.xml')}
        cesty.update({'/neexistuje': 404, '/inc/config.php': 404})
        for cesta, cekano in cesty.items():
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{port}{cesta}', timeout=10) as r:
                    stav, telo = r.status, r.read().decode('utf-8')
            except urllib.error.HTTPError as e:
                stav, telo = e.code, e.read().decode('utf-8')
            if stav != cekano:
                chyby.append(f'{cesta}: stav {stav}, čekán {cekano}')
            if re.search(r'(Warning|Notice|Deprecated|Fatal error)</b>:', telo):
                chyby.append(f'{cesta}: chybové hlášení PHP')
            if not cesta.endswith(('.txt', '.xml')) and '</html>' not in telo:
                chyby.append(f'{cesta}: useknutá stránka')
    finally:
        p.terminate()
        p.wait()


def htaccess():
    """Interní soubory musí zakázat některé z pravidel [F]."""
    with open(os.path.join(KOREN, '.htaccess'), encoding='utf-8') as f:
        zakazy = re.findall(r'^RewriteRule (\S+) - \[F,L\]', f.read(), re.M)
    zakazane = ('.git/config', '.github/workflows/pages.yml', 'inc/config.php', 'tests/kontrola.py',
                'skripty/rozhodnuti_apps_script.gs', 'STAV.md', 'README.md', 'build.php')
    for cesta in zakazane:
        if not any(re.search(z, cesta) for z in zakazy):
            chyby.append(f'.htaccess nezakazuje {cesta}')
    for cesta in ('index.php', 'assets/js/menu.js', 'rozhodnuti/index.html'):
        if any(re.search(z, cesta) for z in zakazy):
            chyby.append(f'.htaccess zakazuje veřejný soubor {cesta}')


syntaxe()
sestaveni()
server()
htaccess()
for c in chyby:
    print('CHYBA', c)
print('v pořádku' if not chyby else f'chyb: {len(chyby)}')
sys.exit(1 if chyby else 0)
