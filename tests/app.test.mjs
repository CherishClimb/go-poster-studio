import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const asset = name => readFileSync(new URL(`../assets/${name}`, import.meta.url), 'utf8');
const modules = ['font-library.js', 'font-controls.js', 'script-conversion.js', 'text-translation.js', 'bilingual.js', 'project-library.js'].map(asset);

// Small DOM/canvas doubles let the actual standalone script run without dependencies.
function app(globals = {}) {
  const text = [];
  const context = new Proxy({
    measureText: s => ({ width: String(s).length * 9 }),
    fillText: (...args) => text.push([...args, context.fillStyle]),
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  function element(tag = 'div') {
    return { tag, children: [], style: {}, dataset: {}, value: '',
      classList: { toggle() {} }, setAttribute() {}, addEventListener() {},
      append(...nodes) { this.children.push(...nodes); },
      replaceChildren() { this.children = []; }, click() {}, remove() {}, select() {},
      showModal() { this.open = true; }, close() { this.open = false; }, toDataURL: () => 'data:image/jpeg;base64,AAAA',
      getContext: () => context,
      toBlob: callback => callback(new Blob(['image'])),
    };
  }
  const nodes = new Map();
  const document = {
    documentElement: {}, body: element(), fonts: { ready: Promise.resolve(), load: async () => [{}] },
    createElement: element, createTextNode: text => ({ text }), querySelectorAll: () => [], addEventListener() {},
    querySelector(selector) { if (!nodes.has(selector)) nodes.set(selector, element()); return nodes.get(selector); },
  };
  class Image {
    complete = true; naturalWidth = 100; naturalHeight = 100;
    async decode() { if (this.src.includes('broken')) throw Error('Bad image'); }
  }
  const sandbox = vm.createContext({ POSTER_ARTWORK:{arena:'data:image/png;base64,arena',friendship:'data:image/png;base64,friendship',panorama:'data:image/png;base64,panorama',neon:'data:image/png;base64,neon'}, document, Image, Blob, TextEncoder, URL,
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout() {}, addEventListener() {}, navigator: {}, confirm: () => true, prompt: () => null, ...globals });
  for (const code of [...modules, source]) vm.runInContext(code, sandbox);
  return { run: code => vm.runInContext(code, sandbox), nodes, text };
}

test('all fifteen designs render expected content in all three languages', () => {
  const a = app();
  a.run("state.players.forEach((p,i)=>{p.name='Test Player '+i;p.rank=i%2?'1d':'8k'});state.fields.title='Test title';state.extras=[{text:'Extra text',x:50,y:55,size:16,color:'#123456',align:'center'}]");
  for (const lang of ['zh', 'tw', 'de']) for (const theme of ['ink', 'play', 'modern', 'classic', 'scroll', 'seal', 'bamboo', 'gold', 'blueprint', 'festival', 'arena', 'friendship', 'panorama', 'landscape', 'neon']) {
    a.text.length = 0;
    a.run(`state.lang='${lang}';state.theme='${theme}';build();draw(document.createElement('canvas'),3)`);
    const rendered = a.text.map(row => row[0]);
    for (let i = 0; i < 16; i++) assert.equal(rendered.includes(`Test Player ${i}`), theme !== 'panorama');
    for (const value of ['8k', '1d']) assert.equal(rendered.includes(value), theme !== 'panorama');
    assert.ok(rendered.includes('Extra text'));
    if(theme !== 'scroll' || lang === 'de') assert.ok(rendered.includes('Test title'));
  }
});

test('language changes translate defaults and preserve edited content', () => {
  const a = app();
  a.run("state.fields.title='Custom title';changeLang('de')");
  assert.equal(a.run('state.fields.title'), 'Custom title');
  assert.equal(a.run('state.fields.team1'), 'Team Deutschland');
  a.run("changeLang('tw')");
  assert.equal(a.run('state.fields.team1'), '德國隊');
});

test('wrapped Latin headings prefer word boundaries', () => {
  const a = app();
  a.text.length = 0;
  a.run("wrapped(document.createElement('canvas').getContext('2d'),'Internationales Go-Freundschaftsturnier',420,105,37,'#000000',700,'center',230,2)");
  assert.equal(a.text[0][0], 'Internationales');
  assert.equal(a.text[1][0], 'Go-Freundschaftsturnier');
});

test('version 1 save data round trips and unsafe photo URLs are removed', () => {
  const a = app();
  a.run("state.players[0]={name:'Synthetic Player',rank:'8k',photo:'data:image/png;base64,AAAA'};state.extras=[{text:'Test',x:42,y:63,size:21,color:'#abcdef',align:'left',font:'inherit'}]");
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(parseProject(JSON.parse(JSON.stringify({version:1,...state}))))')), JSON.parse(a.run('JSON.stringify(state)')));
  a.run("state.players[0].photo='https://example.com/participant.jpg'");
  assert.equal(a.run('parseProject({version:1,...state}).players[0].photo'), '');
});

test('malformed projects reject atomically, including inherited language names', () => {
  const a = app();
  for (const mutation of ["d=null", "d.lang='constructor'", "d.fields=[]", "d.players[0]=null", "d.extras=[null]", "d.players=[]", "d.version=2"]) {
    assert.throws(() => a.run(`{let d=JSON.parse(JSON.stringify({version:1,...state}));${mutation};parseProject(d)}`));
  }
  assert.equal(a.run('state.lang'), 'zh');
  assert.equal(a.run('state.players.length'), 16);
});

test('import sanitizes extra text properties and caps collection length', () => {
  const a = app();
  const result = JSON.parse(a.run("JSON.stringify(parseProject({version:1,...state,extras:Array(101).fill({text:'Test',x:-1,y:999,size:500,color:'red',align:'invalid'})}).extras)"));
  assert.equal(result.length, 100);
  assert.deepEqual(result[0], {text:'Test',x:0,y:100,size:100,color:'#22332c',align:'center',font:'inherit'});
});

test('corrupt embedded photo leaves current project unchanged', async () => {
  const a = app();
  await a.run("$('#projectFile').onchange({target:{files:[{text:async()=>JSON.stringify({version:1,...state,fields:{title:'Replacement'},players:state.players.map((p,i)=>i? p:{...p,photo:'data:image/png;base64,broken'})})}],value:'test'}})");
  assert.equal(a.run('state.fields.title'), '香港德国青少年网络围棋擂台赛');
  assert.equal(a.nodes.get('#status').textContent, '无法读取项目文件。');
});

test('PNG export failure is reported and button restored', async () => {
  const a = app();
  await a.run("exportCanvas=async()=>({toBlob:cb=>cb(null)});$('#png').onclick()");
  assert.equal(a.nodes.get('#png').disabled, false);
  assert.equal(a.nodes.get('#status').textContent, '导出失败，请重试。');
});

test('PDF contains A4 page, embedded image and correct byte offsets', async () => {
  const a = app();
  const blob = a.run('jpegPDF(new Uint8Array([255,216,255,217]),2520,3564)');
  const bytes = Buffer.from(await blob.arrayBuffer());
  const pdf = bytes.toString('latin1');
  assert.match(pdf, /\/MediaBox \[0 0 595.276 841.89\]/);
  assert.match(pdf, /\/Width 2520 \/Height 3564/);
  const xref = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(bytes.subarray(xref,xref+4).toString(), 'xref');
  const rows = pdf.slice(xref).split('\n').slice(3,8);
  rows.forEach((row,i) => assert.equal(bytes.subarray(Number(row.slice(0,10)),Number(row.slice(0,10))+7).toString(), `${i+1} 0 obj`));
});

test('page policy blocks remote connections, remote images and forms', () => {
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /img-src 'self' data: blob:;/);
  assert.match(html, /form-action 'none'/);
  assert.doesNotMatch(html, /(?:src|href)=["']https?:/i);
  assert.match(html, /font-src 'self' data:;/);
  const css = readFileSync(new URL('../assets/brush-font.css', import.meta.url), 'utf8');
  assert.match(css, /src:url\("data:font\/ttf;base64,/);
  assert.doesNotMatch(css, /@import|url\(["']?https?:/i);
  assert.doesNotMatch(asset('font-library.css'), /@import|url\(["']?(?:https?:|\/\/)/i);
  for (const code of [source, ...modules]) assert.doesNotMatch(code, /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|importScripts)\b/);
});

test('new templates never draw or decode participant photos', async () => {
  const a = app();
  a.run("state.players[0].photo='data:image/png;base64,broken';photo=()=>{throw Error('Photo rendered')};imageFor=()=>{throw Error('Photo requested')}");
  for (const theme of ['scroll','seal','bamboo','gold','blueprint','festival','arena','friendship','panorama','landscape','neon']) {
    a.run(`state.theme='${theme}';draw(document.createElement('canvas'))`);
    await a.run('exportCanvas()');
    a.run('buildPlayers()');
    const roster = a.nodes.get('#players');
    const tags = node => [node.tag, ...(node.children||[]).flatMap(tags)];
    assert.ok(!tags(roster).includes('img'));
    assert.equal(a.run('state.players[0].photo'), 'data:image/png;base64,broken');
  }
});

test('old version 1 projects gain default typography without losing fields or photos', () => {
  const a = app();
  const result = JSON.parse(a.run("JSON.stringify(parseProject({version:1,lang:'de',theme:'ink',fields:{title:'Old saved title'},players:state.players,extras:[]}))"));
  assert.equal(result.fields.title,'Old saved title');
  assert.equal(result.typography.font,'template');
  assert.equal(result.typography.sizes.title,null);
  assert.equal(result.typography.fonts.title,'inherit');
});

test('font selections and sizes round trip and invalid fonts cannot inject CSS', () => {
  const a = app();
  a.run("state.theme='scroll';state.typography.font='brush';state.typography.fonts.name='sans';state.typography.sizes.title=58;state.typography.sizes.name=25;state.extras=[{text:'Extra',x:50,y:50,size:18,color:'#123456',align:'center',font:'kai'}]");
  const before=JSON.parse(a.run('JSON.stringify(state)'));
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(parseProject({version:1,...state}))')),before);
  const sanitized=JSON.parse(a.run("JSON.stringify(parseTypography({font:'url(https://example.com)',sizes:{title:Infinity,name:900,rank:-2},fonts:{title:'url(https://example.com)',name:'brush'}}))"));
  assert.equal(sanitized.font,'template');
  assert.equal(sanitized.sizes.title,null);
  assert.equal(sanitized.sizes.name,100);
  assert.equal(sanitized.sizes.rank,8);
  assert.equal(sanitized.fonts.title,'inherit');
  assert.equal(sanitized.fonts.name,'brush');
});

test('font resolver honors per-field overrides and brush uses its real regular weight', () => {
  const a = app();
  a.run("state.typography.font='brush';font(document.createElement('canvas').getContext('2d'),42,750,false,'inherit')");
  assert.equal(a.run("document.createElement('canvas').getContext('2d').font.startsWith('400 42px \"Go Brush\"')"),true);
  assert.equal(a.run("resolvedFace('sans')"),'sans');
});

test('font loading failure prevents a misleading brush export', async () => {
  const a = app();
  await assert.rejects(a.run("state.typography.font='brush';document.fonts.load=async()=>[];exportCanvas()"));
});

test('artwork decode failure prevents export and restores the export control', async () => {
  const a = app();
  await a.run("state.theme='arena';POSTER_ARTWORK.arena='data:image/png;base64,broken';$('#png').onclick()");
  assert.equal(a.nodes.get('#png').disabled, false);
  assert.equal(a.nodes.get('#status').textContent, '导出失败，请重试。');
});

test('bundled artwork contains only four fixed embedded PNGs', () => {
  const bundle = readFileSync(new URL('../assets/artwork.js', import.meta.url), 'utf8');
  const sandbox = vm.createContext({});
  vm.runInContext(bundle, sandbox);
  assert.equal(vm.runInContext('Object.keys(POSTER_ARTWORK).join()' , sandbox), 'arena,friendship,panorama,neon');
  assert.equal(vm.runInContext('Object.values(POSTER_ARTWORK).every(src=>src.startsWith("data:image/png;base64,"))', sandbox), true);
});

test('removed templates migrate to friendship with participant fields intact', () => {
  const a = app();
  for (const removed of ['cityboard', 'journey']) {
    a.run(`state.players[0].name='Synthetic Player';state.fields.title='Saved event';state.theme='${removed}'`);
    const reopened = JSON.parse(a.run('JSON.stringify(parseProject({version:1,...state}))'));
    assert.equal(reopened.theme, 'friendship');
    assert.equal(reopened.players[0].name, 'Synthetic Player');
    assert.equal(reopened.fields.title, 'Saved event');
    assert.equal(a.run(`themes.includes('${removed}')`), false);
  }
});

test('friendship calligraphy follows explicit font choices and loads before export', async () => {
  const a = app();
  a.run("state.theme='friendship'");
  assert.equal(a.run("typeFace('title')"), 'brush');
  await assert.rejects(a.run('document.fonts.load=async()=>[];exportCanvas()'));
  a.run("state.typography.font='sans'");
  assert.equal(a.run("resolvedFace(typeFace('title'))"), 'sans');
});

test('global colors and per-field overrides reach text in every layout', () => {
  const a = app();
  a.run("keys.forEach(k=>state.fields[k]=k==='title'?'題':k);state.players.forEach(p=>{p.name='Player';p.rank='8k'});state.typography.color='#123456';state.typography.colors.title='#aabbcc';state.typography.colors.name='#654321';state.typography.colors.rank='#abcdef'");
  for (const theme of a.run('themes.join()').split(',')) {
    a.text.length = 0;
    a.run(`state.theme='${theme}';draw(document.createElement('canvas'))`);
    for (const key of ['eyebrow', 'subtitle', 'date', 'footer']) {
      assert.equal(a.text.find(row=>row[0]===key)?.at(-1), '#123456', `${theme} ${key}`);
    }
    assert.equal(a.text.find(row=>row[0]==='題')?.at(-1), '#aabbcc', theme);
    if (theme !== 'panorama') {
      assert.equal(a.text.find(row=>row[0]==='Player')?.at(-1), '#654321', theme);
      assert.equal(a.text.find(row=>row[0]==='8k')?.at(-1), '#abcdef', theme);
      for (const key of ['team1', 'team2']) assert.equal(a.text.find(row=>row[0]===key)?.at(-1), '#123456');
    }
  }
});

test('project colors round trip, legacy defaults remain unset and invalid colors are rejected', () => {
  const a = app();
  a.run("state.typography.color='#123456';state.typography.colors.title='#aabbcc';state.typography.colors.team1='#abcdef'");
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(parseProject({version:1,...state}))')), JSON.parse(a.run('JSON.stringify(state)')));
  const parsed = JSON.parse(a.run("JSON.stringify(parseTypography({color:'red',colors:{title:'url(https://example.com)',name:'#123456',rank:'#fff'}}))"));
  assert.equal(parsed.color,null);
  assert.equal(parsed.colors.title,null);
  assert.equal(parsed.colors.rank,null);
  assert.equal(parsed.colors.name,'#123456');
  assert.equal(a.run('parseTypography({font:"sans"}).colors.title'),null);
});

// In-memory stand-in for the browser's on-device translator.
function translator(words, calls = []) {
  return { calls, Translator: { create: async options => {
    calls.push(options);
    return { translate: async text => { if (!(text in words)) throw Error('No translation for ' + text); return words[text]; } };
  } } };
}

test('switching language translates edited poster text and extras, never player data', async () => {
  const { Translator, calls } = translator({ '春季围棋大赛': 'Schach-Frühlingsturnier', '欢迎观战': 'Zuschauer willkommen' });
  const a = app({ Translator });
  a.run("state.fields.title='春季围棋大赛';state.fields.team1='斯图加特队';state.fields.eyebrow='以棋会友 · 2028';state.players[0].name='王小明';state.players[0].rank='8k';state.extras=[{text:'欢迎观战',x:50,y:50,size:18,color:'#123456',align:'center',font:'inherit'}]");
  await a.run("changeLang('de')");
  assert.equal(a.run('state.fields.title'), 'Go-Frühlingsturnier');
  assert.equal(a.run('state.fields.team1'), 'Team Stuttgart');
  assert.equal(a.run('state.fields.eyebrow'), 'Freundschaft durch Go · 2028');
  assert.equal(a.run('state.extras[0].text'), 'Zuschauer willkommen');
  assert.equal(a.run('state.players[0].name+state.players[0].rank'), '王小明8k');
  assert.deepEqual({ ...calls[0], monitor: 0 }, { sourceLanguage: 'zh', targetLanguage: 'de', monitor: 0 });
  await a.run("changeLang('zh')");
  assert.equal(a.run('state.fields.title'), '春季围棋大赛');
  assert.equal(a.run('state.extras[0].text'), '欢迎观战');
  assert.equal(calls.length, 1);
});

test('Simplified and Hong Kong Traditional convert offline with context-aware characters', async () => {
  const a = app();
  a.run("state.fields.title='头发与发展 · 围棋里的后台';state.fields.footer='周末在香港网络对弈'");
  await a.run("changeLang('tw')");
  assert.equal(a.run('state.fields.title'), '頭髮與發展 · 圍棋裏的後台');
  assert.equal(a.run('state.fields.footer'), '週末在香港網絡對弈');
  assert.equal(a.run("convertScript('頭髮與發展 · 圍棋裏的後台','zh')"), '头发与发展 · 围棋里的后台');
});

test('corrected translations are kept, and editing the original refreshes them', async () => {
  const { Translator } = translator({ '春季围棋大赛': 'Auto A', '秋季围棋大赛': 'Auto B' });
  const a = app({ Translator });
  const type = text => a.run(`noteEdit(textSlots()[1]);state.fields.title='${text}'`);
  type('春季围棋大赛'); await a.run("changeLang('de')");
  type('Korrigiert'); await a.run("changeLang('zh')");
  assert.equal(a.run('state.fields.title'), '春季围棋大赛');
  await a.run("changeLang('de')");
  assert.equal(a.run('state.fields.title'), 'Korrigiert');
  await a.run("changeLang('zh')"); type('秋季围棋大赛'); await a.run("changeLang('de')");
  assert.equal(a.run('state.fields.title'), 'Auto B');
});

test('text replacing a default in another language becomes the original', async () => {
  const { Translator } = translator({ 'Frühlingsturnier': '春季锦标赛' });
  const a = app({ Translator });
  await a.run("changeLang('de')");
  a.run("noteEdit(textSlots()[1]);state.fields.title='Frühlingsturnier'");
  await a.run("changeLang('tw')");
  assert.equal(a.run('state.fields.title'), '春季錦標賽');
});

test('without a translator the text is kept, named in the status, and retried later', async () => {
  const a = app();
  a.run("state.fields.title='春季围棋大赛'");
  await a.run("changeLang('de')");
  assert.equal(a.run('state.fields.title'), '春季围棋大赛');
  assert.match(a.nodes.get('#status').textContent, /Haupttitel/);
  await a.run("changeLang('tw')");
  assert.equal(a.run('state.fields.title'), '春季圍棋大賽');
  assert.equal(a.run('state.translations.title.texts.de'), undefined);
});

test('a late translation never overwrites typing, a newer language or another project', async () => {
  for (const [action, expected] of [["noteEdit(textSlots()[1]);state.fields.title='Getippt'", 'Getippt'], ["changeLang('zh')", '春季围棋大赛'], ["state=defaultState('de')", 'Jugend-Online-Go: Hongkong × Deutschland']]) {
    let release; const gate = new Promise(r => release = r);
    const a = app({ Translator: { create: async () => ({ translate: () => gate }) } });
    a.run("state.fields.title='春季围棋大赛';globalThis.job=changeLang('de')");
    a.run(action); release('Zu spät'); await a.run('job');
    assert.equal(a.run('state.fields.title'), expected);
  }
});

test('German Go is never translated as the verb to go', async () => {
  const { Translator } = translator({ 'Go-Club': '去俱乐部', 'Weiqi-Club': '威奇俱乐部', 'Wir spielen Go!': '我们玩去！', 'Wir spielen Go-Spiel!': '我们玩围棋游戏！' });
  const a = app({ Translator });
  a.run("changeLang('de');state.fields.title='Go-Club';state.fields.footer='Wir spielen Go!';retranslateFromCurrent()");
  await a.run("changeLang('zh')");
  assert.equal(a.run('state.fields.title'), '围棋俱乐部');
  assert.equal(a.run('state.fields.footer'), '我们玩围棋！');
});

test('chess wording is corrected to Go unless the text is about chess', () => {
  const a = app();
  assert.equal(a.run("prepareGo('一盘棋，欢迎各位棋手')"), '一盘围棋，欢迎各位围棋手');
  assert.equal(a.run("repairGo('棋手','Alle Schachspieler','de')"), 'Alle Go-Spieler');
  assert.equal(a.run("repairGo('象棋','Schach','de')"), 'Schach');
  assert.equal(a.run("repairGo('Go-Turnier','国际象棋锦标赛','zh')"), '围棋锦标赛');
});

// Replaces only the IndexedDB calls; the real storage path is checked in a browser.
const memoryStore = `(()=>{const items=new Map();let last=0;Object.assign(projectStore,{
  list:async()=>[...items.values()].map(v=>v.entry),get:async id=>items.get(id)?.project,
  put:async(entry,project)=>{const id=entry.id??++last;items.set(id,{entry:{...entry,id},project:project||items.get(id).project});return id},
  remove:async id=>{items.delete(id)}})})()`;

test('projects save under a name, reopen with all content and update in place', async () => {
  const a = app(); a.run(memoryStore);
  a.run("state.theme='neon';state.fields.title='Mein Turnier';state.players[3]={name:'Synthetic',rank:'1d',photo:'data:image/png;base64,AAAA'};state.typography.fonts.title='masa'");
  assert.equal(await a.run("saveProject('Frühling',true)"), true);
  const before = a.run('JSON.stringify(state)');
  assert.equal(a.run('hasUnsavedChanges()'), false);
  assert.equal(a.run('newProject()'), true);
  assert.equal(a.run('currentProject'), null);
  await a.run('projectStore.list().then(list=>openProject(list[0]))');
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(state)')), JSON.parse(before));
  a.run("state.fields.title='Geändert'");
  await a.run("$('#save').onclick()");
  const list = await a.run('projectStore.list()');
  assert.equal(list.length, 1);
  assert.equal((await a.run('projectStore.get(1)')).fields.title, 'Geändert');
});

test('unsaved changes are protected and storage failure is reported', async () => {
  const a = app({ confirm: () => false }); a.run(memoryStore);
  await a.run("saveProject('A',true)");
  a.run("state.fields.title='Wichtig'");
  assert.equal(a.run('newProject()'), false);
  assert.equal(await a.run('projectStore.list().then(list=>openProject(list[0]))'), false);
  assert.equal(a.run('state.fields.title'), 'Wichtig');
  a.run("projectStore.put=async()=>{throw Error('QuotaExceeded')}");
  assert.equal(await a.run("saveProject('A')"), false);
  assert.equal(a.run('hasUnsavedChanges()'), true);
  assert.equal(a.nodes.get('#status').textContent, a.run('pt().storageError'));
});

test('saved translations survive a round trip and malformed ones are dropped', async () => {
  const a = app();
  await a.run("state.fields.title='头发';state.extras=[{text:'后台',x:1,y:1,size:9,color:'#123456',align:'left',font:'inherit'}];changeLang('tw')");
  const saved = JSON.parse(a.run('JSON.stringify(parseProject({version:1,...state}))'));
  assert.deepEqual(saved, JSON.parse(a.run('JSON.stringify(state)')));
  assert.equal(saved.translations.title.texts.zh, '头发');
  assert.equal(a.run("parseTranslations({origin:'constructor',texts:{}})"), null);
  assert.equal(a.run("parseTranslations({origin:'zh',texts:{zh:5}})"), null);
});

test('interface wording exists in every language', () => {
  const a = app();
  assert.equal(a.run('Object.keys(BILINGUAL_TEXT.tw).sort().join()'), a.run('Object.keys(BILINGUAL_TEXT.de).sort().join()'));
  for (const table of ['PROJECT_TEXT', 'TRANSLATION_TEXT', 'I']) {
    const keys = lang => a.run(`Object.keys(${table}.${lang}).sort().join()`);
    assert.equal(keys('tw'), keys('zh')); assert.equal(keys('de'), keys('zh'));
  }
  for (const [, key] of html.matchAll(/data-pt="(\w+)"/g)) assert.ok(a.run(`PROJECT_TEXT.zh.${key}`), key);
  for (const [, key] of html.matchAll(/data-t="(\w+)"/g)) assert.ok(a.run(`I.zh.${key}`), key);
});

test('every packaged font file, licence and preview exists for deployment', async () => {
  const { default: files } = await import('../assets/fonts/files.mjs');
  for (const file of files) assert.ok(existsSync(new URL('../' + file, import.meta.url)), file);
  const a = app();
  const library = JSON.parse(a.run('JSON.stringify(FONT_LIBRARY)'));
  for (const key of ['brush', 'masa', 'bakudai', 'yunyou', 'tsanger', 'liyu', 'source-sans', 'source-serif']) {
    for (const file of [library[key].preview, ...library[key].files.map(f => f.path)]) assert.ok(files.includes(file), file);
  }
});

test('brush fonts borrow missing characters from another brush font first', async () => {
  const a = app();
  a.run("state.typography.fonts.title='masa';globalThis.loaded=[];document.fonts.load=async f=>{loaded.push(f);return [{}]}");
  await a.run('prepareFonts()');
  const loaded = a.run('loaded.join()');
  assert.match(loaded, /Go masa/); assert.match(loaded, /Go Brush/); assert.doesNotMatch(loaded, /source/);
  assert.equal(a.run("fallbackFonts('brush').join()"), 'liyu,source-sans,source-serif');
});

test('characters a font only pretends to contain use a fallback', () => {
  const a = app(), css = asset('font-library.css');
  const has = (font, ch) => a.run(`hasGlyph(coverageFor('${font}'),${ch.codePointAt(0)})`);
  for (const ch of 'äöüÄÖÜß') assert.equal(has('liyu', ch), false, ch);
  assert.equal(has('bakudai', '·'), false);
  for (const ch of '围棋圍') assert.equal(has('liyu', ch), true, ch);
  for (const face of ['Go liyu', 'Go bakudai', 'Go masa']) assert.match(css, new RegExp(`"${face}"[^}]*unicode-range:U\\+0-`));
});

const bilingualModes = ['tw-de', 'de-tw'];
const themeList = ['ink', 'play', 'modern', 'classic', 'scroll', 'seal', 'bamboo', 'gold', 'blueprint', 'festival', 'arena', 'friendship', 'panorama', 'landscape', 'neon'];

test('the language menu offers both bilingual modes', () => {
  assert.deepEqual([...html.matchAll(/<option value="([\w-]+)">([^<]+)</g)].map(m => m.slice(1)), [
    ['de', 'Deutsch'], ['zh', '简体中文'], ['tw', '繁體中文'], ['tw-de', '雙語：繁體中文 / Deutsch'], ['de-tw', 'Zweisprachig: Deutsch / 繁體中文']]);
});

test('bilingual modes fill both languages with the requested hierarchy', async () => {
  const a = app();
  await a.run("changeLang('tw-de')");
  assert.equal(a.run('state.fields.title'), '香港・德國青少年圍棋友誼賽');
  assert.equal(a.run('state.fields2.title'), 'Hongkong–Deutschland Jugend-Go-Freundschaftsturnier');
  assert.equal(a.run('state.fields2.team1'), 'Team Deutschland');
  await a.run("changeLang('de-tw')");
  assert.equal(a.run('state.fields.title'), 'Hongkong–Deutschland Jugend-Go-Freundschaftsturnier');
  assert.equal(a.run('state.fields2.title'), '香港・德國青少年圍棋友誼賽');
  for (const key of a.run('keys.join()').split(',')) assert.ok(a.run(`state.fields2.${key}`), key);
  await a.run("changeLang('zh')");
  assert.equal(a.run('state.fields.title'), '香港德国青少年网络围棋擂台赛');
  assert.equal(a.run('Object.keys(state.fields2).length'), 0);
});

test('every template draws the second language below the first, smaller, and players once', async () => {
  for (const mode of bilingualModes) {
    const a = app();
    await a.run(`changeLang('${mode}')`);
    a.run("state.players.forEach((p,i)=>{p.name='Player '+i;p.rank='R'+i});for(const k of keys){state.fields[k]='1'+k;state.fields2[k]='2'+k};state.extras=[{text:'1extra',text2:'2extra',x:50,y:50,size:20,color:'#123456',align:'center',font:'inherit'}];globalThis.rows=[];const real=txt;txt=(g,text,x,y,size,...rest)=>{rows.push({text,y,size});real(g,text,x,y,size,...rest)}");
    for (const theme of themeList) {
      a.run(`state.theme='${theme}';rows.length=0;draw(document.createElement('canvas'))`);
      const rows = JSON.parse(a.run('JSON.stringify(rows)'));
      const roster = theme !== 'panorama';
      for (const key of [...a.run('keys.join()').split(','), 'extra']) {
        if (!roster && key.startsWith('team')) continue;
        const second = rows.filter(r => r.text === '2' + key);
        assert.equal(second.length, 1, `${mode} ${theme} ${key}`);
        // The scroll title is vertical, one character per row.
        if (theme === 'scroll' && key === 'title' && mode === 'tw-de') { assert.ok(rows.filter(r => r.text.length === 1).every(r => r.y < second[0].y)); continue; }
        const first = rows.filter(r => r.text === '1' + key);
        assert.equal(first.length, 1, `${mode} ${theme} ${key}`);
        const gap = second[0].y - first[0].y, ratio = second[0].size / first[0].size;
        assert.ok(gap > 0 && gap < first[0].size * 1.8, `${mode} ${theme} ${key} gap ${gap}`);
        assert.ok(ratio >= .59 && ratio <= .92, `${mode} ${theme} ${key} ratio ${ratio}`);
        if (first[0].size >= 18) assert.ok(ratio <= .7, `${mode} ${theme} ${key} ratio ${ratio}`);
      }
      for (let i = 0; i < 16; i++) for (const text of [`Player ${i}`, `R${i}`]) assert.equal(rows.filter(r => r.text === text).length, roster ? 1 : 0);
    }
  }
});

test('lines break between words, never inside a German word or before punctuation', () => {
  const a = app();
  const lines = (text, n) => JSON.parse(a.run(`(()=>{const list=pieces(${JSON.stringify(text)});list.forEach(p=>p.width=p.text.length);return JSON.stringify(partition(list,${n},1)?.map(r=>r.text))})()`));
  assert.deepEqual(lines('Hongkong–Deutschland Jugend-Go-Freundschaftsturnier', 2), ['Hongkong–Deutschland', 'Jugend-Go-Freundschaftsturnier']);
  assert.deepEqual(lines('香港・德國青少年圍棋友誼賽', 2), ['香港・德國青少年', '圍棋友誼賽']);
  assert.deepEqual(lines('Oben\nUnten', 2), ['Oben', 'Unten']);
  assert.equal(a.run("pieces('Freundschaftsturnier').length"), 1);
  for (const row of lines('一盤棋，一份友誼。歡迎參加！', 3)) assert.doesNotMatch(row, /^[，。！]/);
});

test('second-language font, size, weight and color are independent and follow their text', async () => {
  const a = app();
  await a.run("changeLang('tw-de')");
  a.run("state.theme='seal';state.typography.fonts.title='masa';state.typography.sizes.title=44;state.style2={fonts:{title:'source-serif'},sizes:{title:20},weights:{title:800},colors:{title:'#00aa00'}}");
  const styles = () => JSON.parse(a.run("JSON.stringify(unitStyles({key:'title',size:50,color:'#111111',weight:700}))"));
  assert.deepEqual(styles().map(s => [s.face, s.size, s.color]), [['masa', 44, '#111111'], ['source-serif', 20, '#00aa00']]);
  assert.equal(styles()[1].weight, 800);
  await a.run("changeLang('de-tw')");
  assert.deepEqual(styles().map(s => [s.face, s.size, s.color]), [['source-serif', 44, '#00aa00'], ['masa', 20, '#00aa00']]);
  await a.run("changeLang('tw-de')");
  assert.deepEqual(styles().map(s => s.face), ['masa', 'source-serif']);
});

test('calligraphy stays with Chinese while German is clean by default', async () => {
  const a = app();
  for (const theme of ['scroll', 'seal', 'friendship']) {
    await a.run(`changeLang('tw-de');state.theme='${theme}'`);
    assert.deepEqual(JSON.parse(a.run("JSON.stringify(unitStyles({key:'title',size:50}).map(s=>s.face))")), ['brush', 'sans']);
    await a.run("changeLang('de-tw')");
    assert.deepEqual(JSON.parse(a.run("JSON.stringify(unitStyles({key:'title',size:50}).map(s=>s.face))")), ['sans', 'brush']);
  }
  a.run("state.typography.font='masa'");
  assert.equal(a.run("bilingualFace('inherit','de','title')"), 'sans');
  assert.equal(a.run("resolvedFace(bilingualFace('inherit','tw','title'))"), 'masa');
});

test('hand-written text in either language survives every mode change', async () => {
  const { Translator } = translator({ '春季賽': 'Auto', '春季赛': 'Auto' });
  const a = app({ Translator });
  await a.run("changeLang('tw-de')");
  a.run("{const s=textSlots()[1];noteEdit(s);s.set('春季賽');noteEdit(s,1);s.setSecond('Mein Frühling')}");
  for (const mode of ['de-tw', 'de', 'tw-de', 'tw', 'zh', 'de-tw', 'tw-de']) await a.run(`changeLang('${mode}')`);
  assert.equal(a.run('state.fields.title'), '春季賽');
  assert.equal(a.run('state.fields2.title'), 'Mein Frühling');
  await a.run("changeLang('de')");
  assert.equal(a.run('state.fields.title'), 'Mein Frühling');
});

test('a changed main text refreshes the second language unless it was edited by hand', async () => {
  const { Translator } = translator({ '春季赛': 'Frühling', '秋季赛': 'Herbst' });
  const a = app({ Translator });
  await a.run("changeLang('tw-de')");
  const edit = text => a.run(`(()=>{const s=textSlots()[1];noteEdit(s);s.set('${text}');return updateSecond([s])})()`);
  await edit('春季賽'); assert.equal(a.run('state.fields2.title'), 'Frühling');
  await edit('秋季賽'); assert.equal(a.run('state.fields2.title'), 'Herbst');
  a.run("{const s=textSlots()[1];noteEdit(s,1);s.setSecond('Eigener Titel')}");
  await edit('春季賽'); assert.equal(a.run('state.fields2.title'), 'Eigener Titel');
  assert.match(a.nodes.get('#status').textContent, /主標題/);
  await a.run('retranslateFromCurrent()');
  assert.equal(a.run('state.fields2.title'), 'Frühling');
});

test('an original German title is not overwritten when its Chinese translation is corrected', async () => {
  const { Translator } = translator({ 'Frühlingsturnier': '春季赛', '春季锦标赛': 'Falsch' });
  const a = app({ Translator });
  a.run("changeLang('de');{const s=textSlots()[1];noteEdit(s);s.set('Frühlingsturnier')}");
  await a.run("changeLang('tw-de')");
  assert.deepEqual([a.run('state.fields.title'), a.run('state.fields2.title')], ['春季賽', 'Frühlingsturnier']);
  await a.run("(()=>{const s=textSlots()[1];noteEdit(s);s.set('春季錦標賽');return updateSecond([s])})()");
  assert.equal(a.run('state.fields2.title'), 'Frühlingsturnier');
});

test('a second text emptied on purpose stays hidden and missing translators are named', async () => {
  const a = app();
  await a.run("changeLang('tw-de')");
  a.run("{const s=textSlots()[0];noteEdit(s,1);s.setSecond('')}");
  await a.run("changeLang('tw')"); await a.run("changeLang('tw-de')");
  assert.equal(a.run('state.fields2.eyebrow'), undefined);
  a.run("state.theme='ink'"); a.text.length = 0; a.run("draw(document.createElement('canvas'))");
  assert.ok(a.text.some(row => row[0] === '以棋會友 · 2027'));
  await a.run("(()=>{const s=textSlots()[1];noteEdit(s);s.set('春季賽');return updateSecond([s])})()");
  assert.equal(a.run('state.fields2.title'), undefined);
  assert.match(a.nodes.get('#status').textContent, /主標題 \(Deutsch\)/);
});

test('bilingual projects round trip and invalid bilingual data is dropped', async () => {
  const a = app();
  await a.run("changeLang('tw-de')");
  a.run("{const s=textSlots()[1];noteEdit(s,1);s.setSecond('Eigener Titel')};state.style2.colors.title='#aabbcc';state.style2.sizes.team1=14;state.extras=[{text:'甲',text2:'A',font2:'sans',size2:12,weight2:700,color2:'#112233',x:1,y:1,size:9,color:'#123456',align:'left',font:'inherit'}]");
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(parseProject(JSON.parse(JSON.stringify({version:1,...state}))))')), JSON.parse(a.run('JSON.stringify(state)')));
  const bad = JSON.parse(a.run("JSON.stringify(parseProject({version:1,...state,second:'zh',style2:{fonts:{title:'url(x)'},colors:{title:'red'},sizes:{title:'9'}},fields2:{title:5,other:'x'}}))"));
  assert.equal(bad.second, null);
  assert.deepEqual([bad.style2, bad.fields2], [{ colors: {}, fonts: {}, sizes: {}, weights: {} }, {}]);
  const old = JSON.parse(a.run("JSON.stringify(parseProject({version:1,lang:'de',theme:'ink',fields:{title:'Alt'},players:state.players,extras:[]}))"));
  assert.equal(old.second, null);
});

test('player positions replace numbers for both teams in every language mode', async () => {
  const labels = {
    tw: ['先鋒', '副先鋒', '三將', '四將', '五將', '六將', '副將', '主將'], zh: ['先锋', '副先锋', '三将', '四将', '五将', '六将', '副将', '主将'],
    de: ['Startspieler', '2. Spieler', '3. Spieler', '4. Spieler', '5. Spieler', '6. Spieler', 'Vizekapitän', 'Kapitän'],
  };
  const a = app();
  for (const mode of ['zh', 'tw', 'de', ...bilingualModes]) for (const theme of themeList) {
    await a.run(`changeLang('${mode}')`);
    a.text.length = 0; a.run(`state.theme='${theme}';draw(document.createElement('canvas'))`);
    const drawn = a.text.map(row => row[0]);
    // Bilingual posters name the positions once, in the main language.
    for (const [i, lang] of mode.split('-').entries()) {
      const expected = theme === 'panorama' || i ? [] : [...labels[lang], ...labels[lang]];
      assert.deepEqual(drawn.filter(text => labels[lang].includes(text)), expected, `${mode} ${theme}`);
    }
    assert.ok(!drawn.some(text => /^0[1-8]$/.test(text)), `${mode} ${theme}`);
  }
});

test('edits made while another translation is still running are all translated', async () => {
  let release; const pack = new Promise(resolve => { release = resolve; }); let created = 0;
  const words = { '春季赛': 'Frühling', '欢迎大家': 'Willkommen' };
  const a = app({ Translator: { create: async () => { created++; await pack; return { translate: async text => words[text] ?? text, destroy() {} }; } } });
  await a.run("changeLang('tw-de')");
  const edit = (i, text) => a.run(`(()=>{const s=textSlots()[${i}];noteEdit(s);s.set('${text}');return updateSecond([s])})()`);
  const jobs = [edit(1, '春季賽'), edit(2, '歡迎大家')];
  release(); await Promise.all(jobs);
  assert.deepEqual([a.run('state.fields2.title'), a.run('state.fields2.subtitle'), created], ['Frühling', 'Willkommen', 1]);
});

test('changed wording without a translation never falls back to the outdated one', async () => {
  const a = app();
  await a.run("changeLang('tw-de')");
  await a.run("(()=>{const s=textSlots()[3];noteEdit(s);s.set('三月六日');return updateSecond([s])})()");
  for (const mode of ['de-tw', 'de', 'zh', 'tw', 'tw-de']) await a.run(`changeLang('${mode}')`);
  assert.equal(a.run('state.fields.date'), '三月六日');
  assert.equal(a.run('state.fields2.date'), undefined);
});

test('the golden landscape exists with and without a roster and shares one artwork', async () => {
  const a = app();
  for (const lang of ['zh', 'tw', 'de']) assert.equal(a.run(`I.${lang}.styles.length`), a.run('themes.length'));
  assert.deepEqual([a.run("I.zh.styles[themes.indexOf('panorama')]"), a.run("I.zh.styles[themes.indexOf('landscape')]"), a.run("I.zh.styles[themes.indexOf('neon')]")],
    ['金色山海 · 无名单', '金色山海 · 有名单', '蓝焰对弈 · 无照片']);
  assert.equal(a.run("artworkFor('landscape')===artworkFor('panorama')"), true);
  a.run("state.theme='landscape'"); assert.equal(a.run('hasRoster()&&isTextOnly()'), true);
  assert.equal(a.run("parseProject(JSON.parse(JSON.stringify({version:1,...state}))).theme"), 'landscape');
  await a.run('exportCanvas()');
});

test('position labels match the player names and ranks sit close to them in every template', async () => {
  const a = app();
  a.run("state.typography.fonts.name='serif';state.typography.sizes.name=17;state.players.forEach(p=>{p.name='王小明';p.rank='3d'});globalThis.rows=[];const real=txt;txt=(g,text,x,y,size,color,weight,align,max,serif,face)=>{rows.push({text,x,y,size,weight,face,width:(font(g,size,weight,serif,face),g.measureText(text).width)});real(g,text,x,y,size,color,weight,align,max,serif,face)}");
  for (const mode of ['zh', 'tw', 'de', ...bilingualModes]) for (const theme of themeList.filter(t => t !== 'panorama')) {
    await a.run(`changeLang('${mode}')`);
    a.run(`state.theme='${theme}';rows.length=0;draw(document.createElement('canvas'))`);
    const rows = JSON.parse(a.run('JSON.stringify(rows)')), name = rows.find(r => r.text === '王小明'), label = rows.find(r => r.text === a.run('positionName(0)')), rank = rows.find(r => r.text === '3d');
    assert.deepEqual([label.size, label.weight, label.face], [name.size, name.weight, name.face], `${mode} ${theme}`);
    if (['ink', 'play', 'modern', 'classic'].includes(theme)) continue;
    assert.equal(label.y, name.y);
    const gap = rank.x - name.x - Math.max(name.width, name.size * 3);
    assert.ok(gap > 8 && gap < name.size * 1.2, `${mode} ${theme} ${gap}`);
  }
});
