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
    fillText: (...args) => text.push(args),
    createRadialGradient: () => ({ addColorStop() {} }),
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
    documentElement: {}, body: element(), fonts: { ready: Promise.resolve() },
    createElement: element, createTextNode: text => ({ text }), querySelectorAll: () => [],
    querySelector(selector) { if (!nodes.has(selector)) nodes.set(selector, element()); return nodes.get(selector); },
  };
  class Image {
    complete = true; naturalWidth = 100; naturalHeight = 100;
    async decode() { if (this.src.includes('broken')) throw Error('Bad image'); }
  }
  const sandbox = vm.createContext({ document, Image, Blob, TextEncoder, URL,
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout() {} });
  vm.runInContext(source, sandbox);
  return { run: code => vm.runInContext(code, sandbox), nodes, text };
}

test('four designs render all sixteen players in all three languages', () => {
  const a = app();
  a.run("state.players.forEach((p,i)=>{p.name='Test Player '+i;p.rank=i%2?'1d':'8k'});state.fields.title='Test title';state.extras=[{text:'Extra text',x:50,y:55,size:16,color:'#123456',align:'center'}]");
  for (const lang of ['zh', 'tw', 'de']) for (const theme of ['ink', 'play', 'modern', 'classic']) {
    a.text.length = 0;
    a.run(`state.lang='${lang}';state.theme='${theme}';build();draw(document.createElement('canvas'),3)`);
    const rendered = a.text.map(row => row[0]);
    for (let i = 0; i < 16; i++) assert.ok(rendered.includes(`Test Player ${i}`));
    for (const value of ['8k', '1d', 'Test title', 'Extra text']) assert.ok(rendered.includes(value));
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
  a.run("state.players[0]={name:'Synthetic Player',rank:'8k',photo:'data:image/png;base64,AAAA'};state.extras=[{text:'Test',x:42,y:63,size:21,color:'#abcdef',align:'left'}]");
  assert.equal(a.run('JSON.stringify(parseProject(JSON.parse(JSON.stringify({version:1,...state}))))'), a.run('JSON.stringify(state)'));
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
  assert.deepEqual(result[0], {text:'Test',x:0,y:100,size:100,color:'#22332c',align:'center'});
});

test('corrupt embedded photo leaves current project unchanged', async () => {
  const a = app();
  await a.run("$('#projectFile').onchange({target:{files:[{text:async()=>JSON.stringify({version:1,...state,fields:{title:'Replacement'},players:state.players.map((p,i)=>i? p:{...p,photo:'data:image/png;base64,broken'})})}],value:'test'}})");
  assert.equal(a.run('state.fields.title'), '国际青少年围棋友谊赛');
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
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href=/i);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|indexedDB)\b/);
});
