// Bilingual posters: state.lang is the primary language, state.second the language set
// directly below it. Both texts of a field are laid out as one unit with a shared position.
const SECOND_RATIO=.65,MIN_SECOND=11;
const BILINGUAL_TITLE={tw:'香港・德國青少年圍棋友誼賽',de:'Hongkong–Deutschland Jugend-Go-Freundschaftsturnier'};
const LANGUAGE_NAME={zh:'简体中文',tw:'繁體中文',de:'Deutsch'};
const BILINGUAL_TEXT={
  zh:{second:'第二语言',secondStyle:'字体与样式',secondSize:'字号（留空 = 主文字的 65%）',hint:''},
  tw:{second:'第二語言',secondStyle:'字型與樣式',secondSize:'字級（留空 = 主文字的 65%）',hint:'每項文字可分別編輯兩種語言，德文顯示在中文正下方；留空則不顯示。修改主要文字後，未手動改過的德文會自動更新。書法字型只套用於中文，德文預設使用簡潔的無襯線字型。隊員姓名與段級位不會重複。',
    update:'從繁體中文重新翻譯全部德文',confirmUpdate:'你手動修改過的德文將被新的翻譯取代。是否繼續？',kept:'德文曾手動修改，未自動更新，請檢查：'},
  de:{second:'Zweitsprache',secondStyle:'Schrift und Stil',secondSize:'Größe (leer = 65 % des Haupttexts)',hint:'Beide Sprachen sind einzeln bearbeitbar; Chinesisch steht direkt unter dem deutschen Text und entfällt, wenn das Feld leer ist. Nach Änderungen am Haupttext wird nicht selbst bearbeitetes Chinesisch automatisch aktualisiert. Kalligrafieschriften gelten nur für Chinesisch. Namen und Ränge erscheinen nur einmal.',
    update:'Chinesische Texte neu aus dem Deutschen übersetzen',confirmUpdate:'Selbst bearbeitete chinesische Texte werden durch neue Übersetzungen ersetzt. Fortfahren?',kept:'Selbst bearbeitetes Chinesisch wurde nicht aktualisiert, bitte prüfen: '},
};
const bt=()=>BILINGUAL_TEXT[state.lang];
const languageMode=()=>state.second?state.lang+'-'+state.second:state.lang;
const writingSystem=lang=>lang==='de'?'latin':'han';

// Secondary styles. Empty values follow the primary text.
const defaultSecondStyle=()=>({colors:{},fonts:{},sizes:{},weights:{}});
function parseSecondStyle(value){
  const result=defaultSecondStyle();if(!record(value))return result;
  for(const key of keys){
    const size=value.sizes?.[key],face=value.fonts?.[key],weight=validWeight(value.weights?.[key]);
    if(typeof size==='number')result.sizes[key]=clamp(size,8,100,18);
    if(fontOptions.slice(1).includes(face))result.fonts[key]=face;
    if(weight)result.weights[key]=weight;
    if(validColor(value.colors?.[key]))result.colors[key]=value.colors[key];
  }
  return result;
}
function parseSecondExtra(e){
  const result={};
  if(typeof e.text2==='string')result.text2=str(e.text2);
  if(typeof e.size2==='number')result.size2=clamp(e.size2,8,100,12);
  if(fontOptions.slice(1).includes(e.font2))result.font2=e.font2;
  if(validWeight(e.weight2))result.weight2=e.weight2;
  if(validColor(e.color2))result.color2=e.color2;
  return result;
}
const setOrDelete=(target,key,value)=>{if(value===null||value===undefined||value===0||value==='inherit')delete target[key];else target[key]=value};
// Fonts, weights and colours belong to the text, so they follow it when the roles change.
// Sizes belong to the hierarchy and stay with the primary or secondary position.
function exchangeStyles(){
  const first=state.typography,second=state.style2;
  for(const key of keys){
    for(const [kind,empty] of [['fonts','inherit'],['weights',0],['colors',null]]){
      const value=first[kind][key];first[kind][key]=second[kind][key]??empty;setOrDelete(second[kind],key,value);
    }
  }
  for(const e of state.extras){
    const {font='inherit',weight=0,color}=e;
    e.font=e.font2||'inherit';setOrDelete(e,'font2',font);
    if(e.weight2||weight){e.weight=e.weight2||0;setOrDelete(e,'weight2',weight)}
    if(e.color2){e.color=e.color2;e.color2=color}
  }
}

// Calligraphy suits the Chinese text only; German stays clean unless a font is chosen for it.
const cleanFonts=['sans','serif','source-sans','source-serif'];
function bilingualFace(chosen,lang,key,role=0){
  if(chosen&&chosen!=='inherit')return chosen;
  const whole=state.typography.font;
  if(lang==='de')return cleanFonts.includes(whole)?whole:'sans';
  const face=whole==='template'?(palette().fieldFonts?.[key]||palette().typeface||'inherit'):'inherit';
  // Brush strokes blur at second-line sizes, so only a title keeps the template's calligraphy.
  return role&&key!=='title'&&whole==='template'&&face==='brush'?'serif':face;
}

// ---- Line breaking: only between words, balanced, never inside a German word. ----
const segmenters={};
function words(text){
  if(typeof Intl.Segmenter!=='function')return text.match(/\p{Script=Han}|\s+|[\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}\s]/gu)||[];
  const segmenter=segmenters.word??=new Intl.Segmenter('zh-Hant',{granularity:'word'});
  return Array.from(segmenter.segment(text),part=>part.segment);
}
// Cost of ending a line between two neighbours; Infinity forbids it.
function breakCost(before,after,spaced){
  const a=Array.from(before).at(-1),b=Array.from(after)[0];
  if(/[，。、：；！？）」』》,.:;!?)\]…%]/.test(b))return Infinity;
  if(/[（「『《(\[]/.test(a)||!spaced&&/[・·]/.test(b))return Infinity;
  if(/[×·・•|+&]/.test(a)||/[×·・•|+&]/.test(b))return spaced||/[・·]/.test(a)?3:Infinity;
  if(/[，。、：；！？,.:;!?]/.test(a))return spaced||hasHan(b)||/[，。、：；！？]/.test(a)?0:Infinity;
  if(spaced)return /\d/.test(a)&&/[\p{L}\d]/u.test(b)||/\d\.?$/.test(before)?3:1;
  if(/[（「『《(\[]/.test(b))return .5;
  if(/[-–/]/.test(a))return /\p{L}/u.test(b)?3:Infinity;
  if(hasHan(a)&&hasHan(b))return 1;
  if(hasHan(a)&&/\d/.test(b))return 3;
  if(hasHan(a)!==hasHan(b)&&/\p{L}/u.test(a)&&/\p{L}/u.test(b))return 2;
  return Infinity;
}
// Unbreakable pieces with the cost of breaking after each one.
function pieces(text){
  const result=[];
  text.split('\n').forEach((paragraph,index)=>{
    if(index&&result.length)result.at(-1).must=true;
    let spaced=false;
    for(const word of words(paragraph.trim())){
      if(!word.trim()){spaced=true;result.at(-1).space=true;continue}
      const last=result.at(-1),cost=!last||last.must?0:breakCost(last.text,word,spaced);
      if(cost===Infinity&&last&&!last.must)last.text+=(spaced?' ':'')+word,last.space=false;
      else{if(last)last.cost=cost;result.push({text:word,cost:0,space:false,must:false})}
      spaced=false;
    }
  });
  return result;
}
// Best way to set the pieces in exactly n lines, or null.
function partition(list,n,spaceWidth){
  const count=list.length,starts=[0];for(const item of list)starts.push(starts.at(-1)+item.width+(item.space?spaceWidth:0));
  const width=(i,j)=>starts[j]-starts[i]-(list[j-1].space?spaceWidth:0),ideal=Math.max(1,width(0,count)/n);
  let best=Array(count+1).fill(Infinity);best[0]=0;const trace=[];
  for(let line=0;line<n;line++){
    const next=Array(count+1).fill(Infinity),from=[];
    for(let i=0;i<count;i++)if(best[i]<Infinity)for(let j=i+1;j<=count;j++){
      const share=width(i,j)/ideal,score=best[i]+share*share+(j<count&&!list[j-1].must?list[j-1].cost*.25:0)+line*share*.001;
      if(score<next[j]){next[j]=score;from[j]=i}
      if(list[j-1].must)break;
    }
    trace.push(from);best=next;
  }
  if(best[count]===Infinity)return null;
  const rows=[];let end=count;
  for(let line=n-1;line>=0;line--){const start=trace[line][end];rows.unshift({text:list.slice(start,end).map((item,i,all)=>item.text+(item.space&&i<all.length-1?' ':'')).join(''),width:width(start,end)});end=start}
  return rows;
}
// Fewest lines that keep the text close to its largest possible size.
function fitLines(g,text,{size,weight,face,serif=false},max,maxLines){
  const list=pieces(String(text));if(!list.length)return {rows:[],size};
  font(g,100,weight,serif,face);
  for(const item of list)item.width=g.measureText(item.text).width/100;
  const space=g.measureText(' ').width/100,options=[];
  const least=1+list.filter(item=>item.must).length;
  for(let n=least;n<=Math.max(least,Math.min(maxLines,list.length));n++){
    const rows=partition(list,n,space);if(rows)options.push({rows,size:Math.min(size,max/Math.max(...rows.map(row=>row.width)))});
  }
  const largest=Math.max(...options.map(option=>option.size)),chosen=options.find(option=>option.size>=largest*.85);
  // Real fonts are not perfectly linear, so confirm the final size.
  let final=Math.max(6,chosen.size);const rows=chosen.rows.map(row=>row.text);
  for(font(g,final,weight,serif,face);final>6&&rows.some(row=>g.measureText(row).width>max+.5);font(g,final,weight,serif,face))final=Math.max(6,final-.5);
  return {rows,size:final};
}

// ---- One bilingual unit: {key|extra, size, color, weight, ...} ----
function unitStyles(unit){
  const {key,extra}=unit,first=state.typography,second=state.style2;
  if(extra)return [
    {text:extra.text,size:extra.size,weight:extra.weight||first.weight||600,color:extra.color,face:bilingualFace(extra.font,state.lang)},
    {text:extra.text2||'',size:extra.size2,weight:extra.weight2||first.weight||450,color:extra.color2||extra.color,face:bilingualFace(extra.font2,state.second,undefined,1)}];
  const color=first.colors[key]||first.color||unit.color;
  return [
    {text:state.fields[key],size:first.sizes[key]??unit.size,weight:first.weights[key]||first.weight||unit.weight||600,color,serif:unit.serif,face:bilingualFace(first.fonts[key],state.lang,key)},
    {text:state.fields2[key]||'',size:second.sizes[key],weight:second.weights[key]||first.weight||(key==='title'?500:450),color:second.colors[key]||color,serif:unit.serif,face:bilingualFace(second.fonts[key],state.second,key,1)}];
}
function layoutUnit(g,unit,max,scale=1){
  const [first,second]=unitStyles(unit),lines=[];let height=0,size=first.size*scale;
  const add=(style,wanted,maxLines,gap)=>{
    if(!style.text.trim())return wanted;
    const fitted=fitLines(g,style.text,{...style,size:wanted},max,maxLines);
    if(lines.length)height+=gap*fitted.size;
    for(const row of fitted.rows){lines.push({...style,text:row,size:fitted.size,y:height+fitted.size*.6});height+=fitted.size*1.2}
    return fitted.size;
  };
  const primary=unit.skipPrimary?size:add(first,size,(unit.lines||1)+(unit.key==='title'&&state.lang==='de'?1:0),0);
  if(second.text.trim()!==first.text.trim())
    add(second,second.size?second.size*scale:Math.min(primary,Math.max(MIN_SECOND,primary*SECOND_RATIO)),(unit.lines||1)+(unit.key==='title'||unit.extra?1:0),.18);
  return {unit,lines,height};
}
function drawUnit(g,{unit,lines},x,top,align,max){
  g.save();
  if(unit.skew)g.transform(1,0,-unit.skew,1,unit.skew*(top+30),0);
  for(const line of lines){
    const y=top+line.y,paint=(text,at,color)=>txt(g,text,at,y,line.size,color,line.weight,align,max+1,line.serif,line.face);
    if(!unit.accent||align!=='left'||line.color!==unit.color){paint(line.text,x,line.color);continue}
    let at=x;for(const part of line.text.split(/(圍棋|围棋|\bGo\b)/)){if(!part)continue;font(g,line.size,line.weight,line.serif,line.face);const width=g.measureText(part).width;paint(part,at,/^(圍棋|围棋|Go)$/.test(part)?unit.accent:line.color);at+=width}
  }
  g.restore();
}
// Stack units between top and bottom. Everything shrinks together until it fits, so the
// hierarchy survives long texts; spare room becomes whitespace between the units.
function bilingualStack(g,units,{x,align='center',width,top,bottom,gap=12,spread=1.8,anchor=.5}){
  const room=bottom-top;let laid,total,scale=1;
  for(;;scale-=.04){
    laid=units.map(unit=>layoutUnit(g,unit,(unit.width||width)-(unit.dx||0),scale)).filter(item=>item.lines.length);
    total=laid.reduce((sum,item)=>sum+item.height,0)+gap*scale*Math.max(0,laid.length-1);
    if(total<=room||scale<.35)break;
  }
  const extra=laid.length>1?Math.min((room-total)/(laid.length-1),gap*scale*(spread-1)):0;
  total+=Math.max(0,extra)*Math.max(0,laid.length-1);
  let y=top+Math.max(0,room-total)*anchor;const boxes={};
  for(const item of laid){
    drawUnit(g,item,x+(item.unit.dx||0),y,align,(item.unit.width||width)-(item.unit.dx||0));
    boxes[item.unit.key]={top:y,bottom:y+item.height,lines:item.lines};y+=item.height+gap*scale+Math.max(0,extra);
  }
  return boxes;
}
const bilingualBox=(g,unit,box)=>bilingualStack(g,[unit],box);
// Drop-in for a single-line field centred on y with the given room around it.
function bilingualField(g,key,x,y,size,color,weight,align,max,height,lines=1){bilingualBox(g,{key,size,color,weight,lines},{x,align,width:max,top:y-height/2,bottom:y+height/2})}

// ---- Editing ----
function secondEditor(index,label,kind){
  const slot=textSlots()[index],key=slot.key,extra=slot.extra,name=LANGUAGE_NAME[state.second],root=el('div','second-language');
  const input=inputField(label+' · '+name,slot.getSecond(),v=>{noteEdit(slot,1);slot.setSecond(v)},kind);
  input.children[1].dataset.second=index;input.children[1].lang=state.second==='de'?'de':'zh-Hant';
  const style=state.style2,read=kindName=>extra?extra[{fonts:'font2',sizes:'size2',weights:'weight2',colors:'color2'}[kindName]]:style[kindName][key];
  const write=kindName=>v=>extra?setOrDelete(extra,{fonts:'font2',sizes:'size2',weights:'weight2',colors:'color2'}[kindName],v):setOrDelete(style[kindName],key,v);
  const face=bilingualFace(read('fonts'),state.second,key,1),title=label+' · '+name+' · ';
  const more=el('details','second-style'),summary=el('summary'),row=el('div','two');summary.textContent=name+' · '+bt().secondStyle;
  more.open=openStyles.has(slot.id);more.addEventListener('toggle',()=>{if(more.open)openStyles.add(slot.id);else openStyles.delete(slot.id)});
  row.append(fontPicker(title+t().font,read('fonts')||'inherit',fontChoices(),v=>{write('fonts')(v);write('weights')(0)}),
    sizeField(title+bt().secondSize,read('sizes'),write('sizes')),
    weightControl(title+t().weight,read('weights')||0,face,write('weights')),
    colorControl(title+t().color,read('colors'),write('colors'),extra?extra.color:state.typography.colors[key]||state.typography.color||palette().text));
  more.append(summary,row);root.append(input,more);return root;
}
// Rebuilding the form after a font choice keeps opened style sections open.
const openStyles=new Set();
