import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// Small DOM/canvas doubles let the actual standalone script run without dependencies.
function app() {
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
      replaceChildren() { this.children = []; }, click() {}, remove() {},
      getContext: () => context,
      toBlob: callback => callback(new Blob(['image'])),
    };
  }
  const nodes = new Map();
  const document = {
    documentElement: {}, body: element(), fonts: { ready: Promise.resolve(), load: async () => [{}] },
    createElement: element, createTextNode: text => ({ text }), querySelectorAll: () => [],
    querySelector(selector) { if (!nodes.has(selector)) nodes.set(selector, element()); return nodes.get(selector); },
  };
  class Image {
    complete = true; naturalWidth = 100; naturalHeight = 100;
    async decode() { if (this.src.includes('broken')) throw Error('Bad image'); }
  }
  const sandbox = vm.createContext({ POSTER_ARTWORK:{arena:'data:image/png;base64,arena',friendship:'data:image/png;base64,friendship',panorama:'data:image/png;base64,panorama'}, document, Image, Blob, TextEncoder, URL,
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout() {} });
  vm.runInContext(source, sandbox);
  return { run: code => vm.runInContext(code, sandbox), nodes, text };
}

test('all thirteen designs render expected content in all three languages', () => {
  const a = app();
  a.run("state.players.forEach((p,i)=>{p.name='Test Player '+i;p.rank=i%2?'1d':'8k'});state.fields.title='Test title';state.extras=[{text:'Extra text',x:50,y:55,size:16,color:'#123456',align:'center'}]");
  for (const lang of ['zh', 'tw', 'de']) for (const theme of ['ink', 'play', 'modern', 'classic', 'scroll', 'seal', 'bamboo', 'gold', 'blueprint', 'festival', 'arena', 'friendship', 'panorama']) {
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
  assert.match(html, /img-src data: blob:/);
  assert.match(html, /form-action 'none'/);
  assert.doesNotMatch(html, /(?:src|href)=["']https?:/i);
  assert.match(html, /font-src data:/);
  const css = readFileSync(new URL('../assets/brush-font.css', import.meta.url), 'utf8');
  assert.match(css, /src:url\("data:font\/ttf;base64,/);
  assert.doesNotMatch(css, /@import|url\(["']?https?:/i);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|indexedDB)\b/);
});

test('new templates never draw or decode participant photos', async () => {
  const a = app();
  a.run("state.players[0].photo='data:image/png;base64,broken';photo=()=>{throw Error('Photo rendered')};imageFor=()=>{throw Error('Photo requested')}");
  for (const theme of ['scroll','seal','bamboo','gold','blueprint','festival','arena','friendship','panorama']) {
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

test('bundled artwork contains only three fixed embedded PNGs', () => {
  const bundle = readFileSync(new URL('../assets/artwork.js', import.meta.url), 'utf8');
  const sandbox = vm.createContext({});
  vm.runInContext(bundle, sandbox);
  assert.equal(vm.runInContext('Object.keys(POSTER_ARTWORK).join()' , sandbox), 'arena,friendship,panorama');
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
