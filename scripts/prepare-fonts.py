"""Maintainer-only packaging of reviewed font sources in .tools/font-sources.

Requires fonttools[woff] and brotli. Never reads participant files.
Full third-party WOFF2s and FontPrime's TTF are copied byte-for-byte; only
OFL/explicitly modification-permitted fonts are converted to WOFF2.
"""
from pathlib import Path
import base64, hashlib, io, json, shutil, sys, unicodedata

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / '.tools/font-tools'))
from fontTools.ttLib import TTFont

SRC = ROOT / '.tools/font-sources'
OUT = ROOT / 'assets/fonts'
for folder in ['web', 'licenses', 'previews']:
    (OUT / folder).mkdir(parents=True, exist_ok=True)

def ranges(cmap):
    result = []
    for cp in sorted(cmap):
        if result and cp == result[-1][1] + 1:
            result[-1][1] = cp
        else:
            result.append([cp, cp])
    return result

def placeholders(path):
    """Characters a font maps to a blank or to a box shared by many unrelated characters.

    Fonts such as Liyu claim these in their cmap, which would stop the fallback from working.
    Raw glyph bytes are compared, so this needs a TTF rather than a WOFF2 source.
    """
    f = TTFont(path, lazy=True)
    data, offsets, ids = f.reader['glyf'], f['loca'].locations, f.getReverseGlyphMap()
    groups = {}
    for cp, name in f.getBestCmap().items():
        if unicodedata.category(chr(cp))[0] in 'LNPSM' or 0xE000 <= cp <= 0xF8FF:
            groups.setdefault(data[offsets[ids[name]]:offsets[ids[name] + 1]], {})[cp] = name
    return {cp for shape, chars in groups.items() if not shape or len(set(chars.values())) >= 5 for cp in chars}

catalog = {}
files = []
checksums = []
coverage = []
corpora = {
    'Simplified': '香港德国青少年网络围棋擂台赛双城连线青春对弈队员姓名段级位',
    'Traditional/HK': '香港德國青少年網絡圍棋擂臺賽雙城連線青春對弈鄺龔黃劉陳張甄麥盧趙鍾佢冇嘅啲喺嘢㗎𨋢',
    'German': 'Deutschland Hongkong Jugend Größe ÄÖÜäöüßẞ 1234',
}
labels = {
    'brush': ['毛笔楷书 · 马善政', '毛筆楷書 · 馬善政', 'Ma Shan Zheng'],
    'masa': ['正风毛笔字体', '正風毛筆字體', '正風毛筆 · Masa'],
    'bakudai': ['莫大毛笔字体', '莫大毛筆字體', '莫大毛筆 · Bakudai'],
    'yunyou': ['字屿云游手书', '字嶼雲遊手書', '字嶼雲遊手書 · Yunyou'],
    'tsanger': ['仓耳周珂正大榜书', '倉耳周珂正大榜書', '倉耳周珂正大榜書 · Tsanger'],
    'liyu': ['漓雨手书', '漓雨手書', '漓雨手書 · Liyu'],
    'source-sans': ['思源黑体', '思源黑體（香港字形）', 'Source Han Sans'],
    'source-serif': ['思源宋体', '思源宋體（香港字形）', 'Source Han Serif'],
}
def register(key, source_names, license_name, region=None, family=None, convert=False, convert_names=(), missing_from=None, blank=''):
    entry = catalog.setdefault(key, {'labels': dict(zip(['zh','tw','de'], labels[key])),
        'family': family or 'Go ' + key, 'weights': [], 'files': [],
        'preview': f'assets/fonts/previews/{key}.png', 'license': f'assets/fonts/licenses/{license_name}'})
    fake = placeholders(SRC / missing_from) if missing_from else set(map(ord, blank))
    if fake:
        # Everything except the placeholders, so the browser falls back for those.
        entry['allowed'] = ranges(set(range(0x110000)) - fake)
    for name in source_names:
        original = (SRC / name).read_bytes()
        f = TTFont(io.BytesIO(original))
        weight = f['OS/2'].usWeightClass
        if 'fvar' in f:
            axis = next(a for a in f['fvar'].axes if a.axisTag == 'wght')
            entry['range'] = [int(axis.minValue), int(axis.maxValue)]
            entry['weights'] = [250,300,400,500,600,700,800,900]
        elif weight not in entry['weights']:
            entry['weights'].append(weight)
        # WOFF2 compression takes minutes per font, so finished conversions are reused.
        # Delete a file in assets/fonts/web to rebuild it.
        compress = convert or name in convert_names
        extension = 'woff2' if compress or name.endswith('.woff2') else 'ttf'
        suffix = region or str(weight)
        path = f'assets/fonts/web/{key}-{suffix}.{extension}'
        if compress:
            # RFNs in the source font are not used by these primary family names.
            if not (ROOT / path).exists() or (ROOT / path).stat().st_mtime < (SRC / name).stat().st_mtime:
                f.flavor = 'woff2'
                f.save(ROOT / path)
        else:
            (ROOT / path).write_bytes(original)
        entry['files'].append({'path':path, 'weight':weight, **({'region':region} if region else {})})
        cmap = {cp: glyph for cp, glyph in f.getBestCmap().items() if cp not in fake}
        if region:
            entry.setdefault('coverage', {})[region] = ranges(cmap)
        else:
            entry['coverage'] = ranges(cmap)
        if weight == 400 or 'fvar' in f:
            for language, text in corpora.items():
                missing = ''.join(c for c in dict.fromkeys(text) if ord(c) not in cmap)
                coverage.append(f'| {key} {region or ""} | {language} | {len(set(text))-len(missing)}/{len(set(text))} | {missing or "—"} |')
        files.append(path)
        checksums.append(f'| {path} | {len((ROOT/path).read_bytes())} | `{hashlib.sha256((ROOT/path).read_bytes()).hexdigest()}` | `{hashlib.sha256(original).hexdigest()}` |')
    entry['weights'].sort()

# The author supplies no Medium WOFF2, so only that weight is converted.
register('masa', ['masa-'+w+('.ttf' if w=='Medium' else '.woff2') for w in ['ExtraLight','Light','Regular','Medium','Bold']], 'masa-OFL.txt', convert_names=('masa-Medium.ttf',), missing_from='masa.ttf')
# Upstream ships WOFF2 only; its blank characters were found by rendering all of them.
register('bakudai', ['bakudai-'+w+'.woff2' for w in ['ExtraLight','Light','Regular','Medium','Bold']], 'bakudai-OFL.txt', blank='·༞ﬁﬂ')
register('yunyou', ['fontprime.ttf'], 'yunyou-license.txt', missing_from='fontprime.ttf')
register('tsanger', ['tsanger.ttf'], 'tsanger.pdf', convert=True, missing_from='tsanger.ttf')
register('liyu', ['liyu.ttf'], 'liyu-OFL.txt', convert=True, missing_from='liyu.ttf')
for kind in ['sans','serif']:
    for region in ['SC','HC']:
        register('source-'+kind, [f'source-{kind}-{region}.woff2'], f'source-{kind}-OFL.txt', region=region)

# Keep the existing embedded Ma Shan Zheng font for direct-file compatibility.
css = (ROOT/'assets/brush-font.css').read_text(encoding='utf-8')
original = base64.b64decode(css.split('base64,')[1].split('"')[0])
f = TTFont(io.BytesIO(original));cmap=f.getBestCmap()
catalog['brush']={'labels':dict(zip(['zh','tw','de'],labels['brush'])), 'family':'Go Brush', 'weights':[400], 'files':[], 'coverage':ranges(cmap), 'preview':'assets/fonts/previews/brush.png', 'license':'assets/fonts/OFL.txt'}

# Font-name previews are drawn by a browser: see scripts/font-previews.html.
files += [f'assets/fonts/previews/{key}.png' for key in catalog]

# Preserve original license text and authorship records.
masa=TTFont(SRC/'masa.ttf')
(OUT/'licenses/masa-OFL.txt').write_text(masa['name'].getDebugName(13),encoding='utf-8')
shutil.copyfile(SRC/'bakudai-OFL.txt',OUT/'licenses/bakudai-OFL.txt')
shutil.copyfile(SRC/'tsanger-license.pdf',OUT/'licenses/tsanger.pdf')
for key in ['sans','serif']:
    shutil.copyfile(SRC/f'{key}-OFL.txt',OUT/f'licenses/source-{key}-OFL.txt')
liyu=TTFont(SRC/'liyu.ttf')
generic=(OUT/'OFL.txt').read_text(encoding='utf-8').split('This Font Software',1)[1]
(OUT/'licenses/liyu-OFL.txt').write_text(liyu['name'].getDebugName(0)+'\n\nThis Font Software'+generic,encoding='utf-8')
shutil.copyfile(SRC/'liyu-readme.md',OUT/'licenses/liyu-ACKNOWLEDGEMENTS.md')
shutil.copyfile(SRC/'masa-readme.md',OUT/'licenses/masa-upstream-README.md')
# Full publisher-specific grant only; do not copy request headers from HTML.
import re, html
page=(SRC/'fontprime.html').read_text(encoding='utf-8')
body=re.sub(r'<(script|style)\b[^>]*>.*?</\1>','',page,flags=re.S)
body=html.unescape(re.sub('<[^>]+>',' ',body));body=re.sub(r'\s+',' ',body)
start=body.index('《字嶼FontPrime 字嶼雲遊手書授權說明》');end=body.index('標籤',start)
(OUT/'licenses/yunyou-license.txt').write_text('Source: https://fontprime.com/font-detail/180.html\nRetrieved: 2026-12-13\n\n'+body[start:end]+'\n',encoding='utf-8')
files += [str(p.relative_to(ROOT)).replace('\\','/') for p in (OUT/'licenses').iterdir() if p.is_file()]

styles=[]
for key,entry in catalog.items():
    allowed=entry.pop('allowed',None)
    unicode_range=';unicode-range:'+','.join(f'U+{a:X}' if a==b else f'U+{a:X}-{b:X}' for a,b in allowed) if allowed else ''
    for item in entry['files']:
        region=item.get('region');family=entry['family']+(' '+region if region else '')
        weight=' '.join(map(str,entry['range'])) if 'range' in entry else str(item['weight'])
        styles.append(f'@font-face{{font-family:"{family}";src:url("{item["path"].removeprefix("assets/")}");font-weight:{weight};font-style:normal;font-display:block{unicode_range}}}')
(ROOT/'assets/font-library.css').write_text('\n'.join(styles)+'\n',encoding='utf-8')
(ROOT/'assets/font-library.js').write_text('// Fixed reviewed font metadata; no user content.\nconst FONT_LIBRARY='+json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
files += ['assets/font-library.css','assets/font-library.js']
(OUT/'files.mjs').write_text('export default '+json.dumps(sorted(set(files)),ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
(OUT/'COVERAGE.md').write_text('# Measured font coverage\n\nCounts are measured from Unicode cmap tables without blank or placeholder glyphs, not a claim of full language coverage. Missing glyphs use another bundled brush font, then Source Han; characters absent there use device fonts.\n\n| Font | Corpus | Covered | Missing |\n|---|---|---|---|\n'+'\n'.join(coverage)+'\n',encoding='utf-8')
(OUT/'CHECKSUMS.md').write_text('# Font checksums\n\n| File | Bytes | Packaged SHA-256 | Original SHA-256 |\n|---|---:|---|---|\n'+'\n'.join(checksums)+'\n',encoding='utf-8')
print('Packaged',len(catalog),'font families;',len(files),'allowlisted assets.')
