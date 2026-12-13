// Font UI and loading stay local: only fixed same-origin font URLs are used.
let fontRequests=null;
const loadedFonts=new Map();
const fontLabel=key=>FONT_LIBRARY[key]?.labels[state.lang]||t().fontNames[fontOptions.indexOf(key)]||key;
const usesTraditional=()=>state.lang==='tw'||state.second==='tw';
const fontRegion=()=>usesTraditional()?'HC':'SC';
function fontInfo(key,requested=400){
  const entry=FONT_LIBRARY[key];
  const weight=entry?.range?Math.max(entry.range[0],Math.min(entry.range[1],requested)):
    entry?entry.weights.reduce((a,b)=>Math.abs(b-requested)<Math.abs(a-requested)?b:a):requested;
  return {key,weight,family:entry?entry.family+(entry.range?' '+fontRegion():''):null};
}
function typeWeight(key){return state.typography.weights[key]||state.typography.weight||0}
const validWeight=value=>Number.isInteger(value)&&value>=0&&value<=1000?value:0;
function weightControl(label,value,face,change){
  const entry=FONT_LIBRARY[resolvedFace(face)];
  if(entry?.range){
    const [min,max]=entry.range,wrap=inputField(`${label} (${min}–${max})`,value||'',v=>change(v===''?0:Math.round(clamp(v,min,max,min))),'number');
    Object.assign(wrap.children[1],{min,max,step:1,placeholder:'Auto'});return wrap;
  }
  const choices=[[0,t().autoWeight],...(entry?.weights||[100,200,300,400,500,600,700,800,900]).map(w=>[w,String(w)])];
  return selectField(label,String(value||0),choices,v=>change(Number(v)));
}
function fontPicker(label,value,choices,change){
  const wrap=el('div','field'),lab=el('label'),details=el('details','font-picker'),summary=el('summary');
  summary.id='field-'+(++fieldId);summary.setAttribute('role','button');summary.setAttribute('aria-label',label);
  lab.htmlFor=summary.id;lab.textContent=label;
  function display(root,key,name){
    if(FONT_LIBRARY[key]){const img=el('img');img.src=FONT_LIBRARY[key].preview;img.alt=name;img.loading='lazy';img.className='font-name-preview';root.append(img)}
    else{root.textContent=name;root.style.fontFamily={sans:'Arial,sans-serif',serif:'Georgia,serif',kai:'KaiTi,serif'}[key]||'inherit'}
  }
  const chosen=choices.find(([key])=>key===value);display(summary,value,chosen?.[1]||fontLabel(value));
  const menu=el('div','font-menu');menu.setAttribute('role','listbox');menu.setAttribute('aria-label',label);
  const buttons=[];
  choices.forEach(([key,name],i)=>{
    const button=el('button','font-option');button.type='button';button.setAttribute('role','option');button.setAttribute('aria-label',name);button.setAttribute('aria-selected',String(key===value));
    display(button,key,name);button.onclick=()=>{change(key);details.open=false;build()};
    button.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()}else if(e.key==='Escape'){details.open=false;summary.focus()}};
    buttons.push(button);menu.append(button);
  });
  summary.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();details.open=true;buttons.find((b,i)=>choices[i][0]===value)?.focus()}};
  // Safari does not focus clicked buttons, so a missing target must not close the menu early.
  details.addEventListener('focusout',e=>{if(e.relatedTarget&&!details.contains(e.relatedTarget))details.open=false});
  details.append(summary,menu);wrap.append(lab,details);return wrap;
}
document.addEventListener('pointerdown',e=>document.querySelectorAll('.font-picker[open]').forEach(menu=>{if(!menu.contains(e.target))menu.open=false}));
function hasGlyph(ranges,cp){
  let lo=0,hi=ranges.length-1;
  while(lo<=hi){const mid=(lo+hi)>>1,[a,b]=ranges[mid];if(cp<a)hi=mid-1;else if(cp>b)lo=mid+1;else return true}return false;
}
function coverageFor(key){const coverage=FONT_LIBRARY[key].coverage;return Array.isArray(coverage)?coverage:coverage[fontRegion()]}
// Brush fonts borrow missing characters from other brush fonts before using Source Han.
const fallbackFonts=key=>(key==='source-serif'?['source-sans']:key==='source-sans'?['source-serif']:['brush','liyu','source-sans','source-serif']).filter(other=>other!==key);
function recordFont(info,text){
  if(!fontRequests||!FONT_LIBRARY[info.key]||!text)return;
  const id=info.key+':'+info.weight;
  if(!fontRequests.has(id))fontRequests.set(id,{...info,text:''});fontRequests.get(id).text+=String(text);
}
function loadFont(key,weight){
  const info=fontInfo(key,weight),id=key+':'+fontRegion()+':'+info.weight;
  if(!loadedFonts.has(id))loadedFonts.set(id,document.fonts.load(`${info.weight} 40px "${info.family}"`).then(faces=>{if(!faces.length)throw Error('Missing font '+key)}).catch(error=>{loadedFonts.delete(id);throw error}));
  return loadedFonts.get(id);
}
function loadBrush(){return loadFont('brush',400)}
async function prepareFonts(){
  const requests=new Map();fontRequests=requests;
  try{draw(el('canvas'),1)}finally{fontRequests=null}
  // Include untruncated source text so a later layout change cannot hide a missing glyph.
  const texts=keys.filter(k=>hasRoster()||!k.startsWith('team')).map(k=>[resolvedFace(typeFace(k)),state.fields[k]]);
  if(hasRoster())for(const p of state.players)texts.push([resolvedFace(typeFace('name')),p.name],[resolvedFace(typeFace('rank')),p.rank]);
  for(const e of state.extras)texts.push([resolvedFace(e.font||'inherit'),e.text]);
  for(const request of requests.values())for(const [key,text] of texts)if(key===request.key)request.text+=text;
  const tasks=[],fallbackChars=new Set(),missingChars=new Set();
  for(const request of requests.values()){
    tasks.push(loadFont(request.key,request.weight));
    for(const ch of new Set(request.text)){
      if(hasGlyph(coverageFor(request.key),ch.codePointAt(0))||/\s/.test(ch))continue;
      const fallback=fallbackFonts(request.key).find(key=>hasGlyph(coverageFor(key),ch.codePointAt(0)));
      if(fallback){tasks.push(loadFont(fallback,request.weight));fallbackChars.add(ch)}else missingChars.add(ch);
    }
  }
  const status=$('#fontStatus');if(tasks.length)status.textContent=t().fontLoading;
  await Promise.all(tasks);await document.fonts.ready;
  status.textContent=missingChars.size?t().systemFallback+Array.from(missingChars).join(''):
    fallbackChars.size?t().hanFallback+Array.from(fallbackChars).join(''):'';
}
