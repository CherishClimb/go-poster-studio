// Poster wording follows the selected language. Chinese scripts are converted offline;
// Chinese/German uses the browser's on-device Translator, so text never leaves the device.
const TRANSLATION_TEXT={
  zh:{translating:'正在翻译海报文字…',preparing:'首次翻译需要下载浏览器语言包，只需一次，可能要几分钟：',translated:'海报文字已翻译，请检查措辞。',retranslate:'以当前文字为准，重新翻译其他语言',retranslateDone:'好的。切换语言时将根据当前文字重新翻译。',
    untranslated:'当前浏览器无法自动翻译以下文字，请手动填写一次，之后切换语言会自动记住（桌面版 Chrome 支持自动翻译）：',translateHint:'切换语言时海报文字会一起翻译，队员姓名保持不变。每种语言的修改会分别保留；修改最初输入的文字后，其他语言会重新翻译。'},
  tw:{translating:'正在翻譯海報文字…',preparing:'首次翻譯需要下載瀏覽器語言套件，只需一次，可能要幾分鐘：',translated:'海報文字已翻譯，請檢查措辭。',retranslate:'以目前文字為準，重新翻譯其他語言',retranslateDone:'好的。切換語言時將根據目前文字重新翻譯。',
    untranslated:'目前瀏覽器無法自動翻譯以下文字，請手動填寫一次，之後切換語言會自動記住（桌面版 Chrome 支援自動翻譯）：',translateHint:'切換語言時海報文字會一併翻譯，隊員姓名保持不變。每種語言的修改會分別保留；修改最初輸入的文字後，其他語言會重新翻譯。'},
  de:{translating:'Postertexte werden übersetzt …',preparing:'Für die erste Übersetzung lädt der Browser einmalig ein Sprachpaket (kann einige Minuten dauern): ',translated:'Postertexte übersetzt. Bitte kurz prüfen.',retranslate:'Andere Sprachen aus dem aktuellen Text neu übersetzen',retranslateDone:'In Ordnung. Beim Sprachwechsel wird aus dem aktuellen Text neu übersetzt.',
    untranslated:'Dieser Browser kann folgende Texte nicht automatisch übersetzen. Bitte einmal eintragen, danach bleiben sie gespeichert (Chrome am Computer übersetzt automatisch): ',translateHint:'Beim Sprachwechsel werden auch die Postertexte übersetzt; Spielernamen bleiben unverändert. Anpassungen bleiben je Sprache erhalten. Wird der ursprüngliche Text geändert, werden die anderen Sprachen neu übersetzt.'},
};
const tt=()=>TRANSLATION_TEXT[state.lang];
const hasHan=text=>/\p{Script=Han}/u.test(text),hasLetters=text=>/\p{L}/u.test(text);

const conversionMaps={};
function convertScript(text,lang){
  const maps=conversionMaps[lang]??=(()=>{
    const pairs=list=>new Map(Array.from({length:list.length/2},(_,i)=>[list[i*2],list[i*2+1]]));
    return {chars:pairs(Array.from(SCRIPT_CONVERSION[lang].chars)),phrases:pairs(SCRIPT_CONVERSION[lang].phrases.split('|'))};
  })();
  let out='';
  for(let i=0;i<text.length;){
    let n=Math.min(8,text.length-i);while(n>1&&!maps.phrases.has(text.slice(i,i+n)))n--;
    if(n>1)out+=maps.phrases.get(text.slice(i,i+n));
    else{const ch=String.fromCodePoint(text.codePointAt(i));out+=maps.chars.get(ch)||ch;n=ch.length}
    i+=n;
  }
  return out;
}

// Short fixed phrases where a general translator lacks the Go context.
const GO_PHRASES=[['围棋','Go'],['以棋会友','Freundschaft durch Go'],['围棋友谊赛','Go-Freundschaftsturnier'],['围棋比赛','Go-Turnier'],['围棋擂台赛','Go-Mannschaftskampf'],['德国','Deutschland'],['香港','Hongkong'],['中国','China'],['斯图加特','Stuttgart'],['柏林','Berlin'],['线上','Online'],['待定','Termin folgt']];
const SEPARATOR=/(\s*[·×|]\s*|\n)/;
function phrase(text,from,to){
  const a=from==='de'?1:0,b=1-a,key=text.trim().toLowerCase();
  const pairs=[...GO_PHRASES];
  I.zh.defaults.forEach((zh,i)=>{
    const left=zh.split(SEPARATOR),right=I.de.defaults[i].split(SEPARATOR);
    if(left.length===right.length)left.forEach((part,n)=>{if(hasLetters(part))pairs.push([part,right[n]])});
  });
  return pairs.find(pair=>pair[a].toLowerCase()===key)?.[b]??null;
}
// zh and de only: Hong Kong text is converted to and from zh around this step.
function splitText(text,from,to){
  return text.split(SEPARATOR).map(part=>{
    if(SEPARATOR.test(part)||!hasLetters(part)||hasHan(part)===(from==='de'))return {done:part};
    const known=phrase(part,from,to);if(known!==null)return {done:known};
    const team=part.trim().match(from==='zh'?/^(.{1,12})队$/:/^Team\s+(.{1,40})$/);
    const wrap=team?(to==='de'?s=>'Team '+s:s=>s+'队'):s=>s;
    if(team){const place=phrase(team[1],from,to);return place!==null?{done:wrap(place)}:{source:team[1],wrap}}
    return {source:part,wrap};
  });
}
// On a Go poster a bare 棋 always means Go, but translators assume chess.
const prepareGo=text=>/象棋|跳棋/.test(text)?text:text.replace(/(?<!围)棋(?=手|友|士|局|赛|会|院|社)/g,'围棋').replace(/(盘|下|学|弈)棋/g,'$1围棋');
function repairGo(source,text,to){
  if(to==='de')return /象棋/.test(source)?text:text.replace(/Schach(?=[a-zäöü])/g,'Go-').replace(/Go-([a-zäöü])/g,(m,c)=>'Go-'+c.toUpperCase()).replace(/\bSchach\b/g,'Go').replace(/\bGo[- ]Go\b/g,'Go').replace(/\bHong Kong\b/g,'Hongkong');
  return /Schach/i.test(source)?text:text.replace(/(国际|中国)?象棋/g,'围棋').replace(/\bGo\s*(?=[\p{Script=Han}])/gu,'围棋').replace(/[维威卫][奇旗]/g,'围棋').replace(/(围棋)+(游戏)?/g,'围棋');
}
// German "Go" is easily read as the English verb; retry with clearer wording when 围棋 is missing.
async function translatePart(translator,source,to){
  if(to==='de')return repairGo(source,(await translator.translate(prepareGo(source))).trim(),to);
  const attempts=/\bGo\b/.test(source)?[source,source.replace(/\bGo\b(?!-)/g,'Go-Spiel'),source.replace(/\bGo\b/g,'Weiqi')]:[source];
  let first='';
  for(const text of new Set(attempts)){
    const result=repairGo(source,(await translator.translate(text)).trim(),to);first||=result;
    if(attempts.length===1||result.includes('围棋'))return result;
  }
  return first;
}
// Returns finished text, or null when the on-device translator is needed.
function translateLocally(text,from,to){
  if(!text.trim()||!hasLetters(text))return text;
  if(from!=='de'&&to!=='de')return convertScript(text,to);
  const parts=splitText(from==='tw'?convertScript(text,'zh'):text,from==='de'?'de':'zh',to==='de'?'de':'zh');
  if(parts.some(part=>part.source))return null;
  const joined=parts.map(part=>part.done).join('');return to==='tw'?convertScript(joined,'tw'):joined;
}
async function translateWith(translator,text,from,to){
  const target=to==='de'?'de':'zh',parts=splitText(from==='tw'?convertScript(text,'zh'):text,from==='de'?'de':'zh',target);
  let out='';
  for(const part of parts){
    if(!part.source){out+=part.done;continue}
    const result=await translatePart(translator,part.source,target);if(!result)throw Error('Empty translation');
    out+=part.wrap(result);
  }
  return to==='tw'?convertScript(out,'tw'):out;
}

// A slot is one piece of poster text. Its memory keeps the wording per language plus the
// language it was first written in; other versions are translations of that original.
function textSlots(){
  return [...keys.map((key,i)=>({label:()=>t().labels[i],get:()=>state.fields[key],set:v=>{state.fields[key]=v},
      memory:()=>state.translations[key],remember:m=>{if(m)state.translations[key]=m;else delete state.translations[key]},initial:lang=>I[lang].defaults[i]})),
    ...state.extras.map((extra,i)=>({label:()=>t().extraText+' '+(i+1),get:()=>extra.text,set:v=>{extra.text=v},
      memory:()=>extra.translations,remember:m=>{if(m)extra.translations=m;else delete extra.translations},initial:lang=>I[lang].newText}))];
}
// Call before storing typed text. Editing the original outdates its translations;
// editing a translation only changes that language.
function noteEdit(slot){
  const memory=slot.memory();if(!memory)return;
  if(memory.origin===state.lang||memory.texts[memory.origin]===slot.initial(memory.origin))slot.remember(null);
}
function parseTranslations(value){
  if(!record(value)||!Object.hasOwn(I,value.origin)||!record(value.texts)||typeof value.texts[value.origin]!=='string')return null;
  return {origin:value.origin,texts:Object.fromEntries(Object.keys(I).filter(lang=>typeof value.texts[lang]==='string').map(lang=>[lang,str(value.texts[lang])]))};
}
let translationRun=0,translationJob=null;
function startTranslator(from,to,run){
  // Must be called straight from the user's action: a first-time language pack needs it.
  if(typeof Translator==='undefined')return Promise.reject(Error('No on-device translator'));
  return Translator.create({sourceLanguage:from==='de'?'de':'zh',targetLanguage:to==='de'?'de':'zh',monitor(m){
    m.addEventListener('downloadprogress',e=>{if(run===translationRun&&e.loaded<1)msg(tt().preparing+Math.round(e.loaded*100)+' %')});
  }});
}
function changeLang(lang){
  const from=state.lang,run=++translationRun,project=state,pending=[];
  if(from===lang)return translationJob;
  for(const slot of textSlots()){
    const text=slot.get(),memory=slot.memory()||{origin:from,texts:{}};
    const original=memory.texts[memory.origin];
    // Text still waiting for a translation is not a version in this language.
    if(from===memory.origin||text!==original)memory.texts[from]=text;
    const source=memory.texts[memory.origin];
    let next=memory.texts[lang];
    if(next===undefined)next=source===slot.initial(memory.origin)?slot.initial(lang):translateLocally(source,memory.origin,lang);
    if(next===null){pending.push({slot,memory,source,from:memory.origin});next=source}else memory.texts[lang]=next;
    slot.remember(memory);slot.set(next);
  }
  state.lang=lang;
  // Start translators now, while the language menu still counts as a user action.
  const translators=new Map();
  for(const item of pending){const source=item.from==='de'?'de':'zh';if(!translators.has(source)){const ready=startTranslator(item.from,lang,run);ready.catch(()=>{});translators.set(source,ready)}}
  build();msg(pending.length?tt().translating:'');
  return translationJob=(async()=>{
    const failed=[];
    for(const {slot,memory,source,from:origin} of pending){
      let result=null;
      try{result=await translateWith(await translators.get(origin==='de'?'de':'zh'),source,origin,lang)}catch{}
      // Ignore late results after another language change, project change or manual edit.
      if(run!==translationRun||state!==project)return;
      if(slot.memory()!==memory||slot.get()!==source)continue;
      if(result===null)failed.push(slot.label());else{memory.texts[lang]=result;slot.set(result)}
    }
    for(const ready of translators.values())ready.then(translator=>translator.destroy?.()).catch(()=>{});
    if(!pending.length||run!==translationRun||state!==project)return;
    refreshTexts();schedule();msg(failed.length?tt().untranslated+failed.join(state.lang==='de'?', ':'、'):tt().translated);
  })();
}
// Update visible inputs in place so a finished translation never moves keyboard focus.
function refreshTexts(){
  const slots=textSlots();
  document.querySelectorAll('[data-slot]').forEach(input=>{const text=slots[input.dataset.slot]?.get();if(text!==undefined&&input.value!==text)input.value=text});
  showTeamNames();
}
function retranslateFromCurrent(){translationRun++;for(const slot of textSlots())slot.remember(null);msg(tt().retranslateDone)}
