// Named projects live in this browser's IndexedDB only; nothing is sent anywhere.
// JSON files remain available as portable backups.
const PROJECT_TEXT={
  zh:{save:'保存项目',projects:'我的项目',newProject:'新建',projectName:'项目名称',saveNew:'另存为新项目',saveNow:'保存',close:'关闭',openProject:'打开',rename:'重命名',exportJson:'导出备份文件',importJson:'导入备份文件',
    noProjects:'还没有保存的项目。点击「保存项目」，下次可在这里直接打开继续编辑。',saved:'已保存：',opened:'已打开：',current:'当前项目：',unsaved:'未保存的新海报',untitled:'未命名海报',
    storageHint:'项目保存在本机的这个浏览器中，换电脑或清除浏览器数据后不会保留。重要项目请另外导出备份文件。',
    confirmDelete:'确定删除这个项目？此操作无法撤销：',confirmDiscard:'当前海报有未保存的修改，继续将丢失这些修改。是否继续？',storageError:'无法使用浏览器存储，项目没有保存。请改用「导出备份文件」。',openError:'无法打开这个项目。'},
  tw:{save:'儲存專案',projects:'我的專案',newProject:'新增',projectName:'專案名稱',saveNew:'另存為新專案',saveNow:'儲存',close:'關閉',openProject:'開啟',rename:'重新命名',exportJson:'匯出備份檔案',importJson:'匯入備份檔案',
    noProjects:'還沒有儲存的專案。點擊「儲存專案」，下次可在這裡直接開啟繼續編輯。',saved:'已儲存：',opened:'已開啟：',current:'目前專案：',unsaved:'未儲存的新海報',untitled:'未命名海報',
    storageHint:'專案儲存在本機的這個瀏覽器中，更換電腦或清除瀏覽器資料後不會保留。重要專案請另外匯出備份檔案。',
    confirmDelete:'確定刪除這個專案？此操作無法復原：',confirmDiscard:'目前海報有未儲存的修改，繼續將遺失這些修改。是否繼續？',storageError:'無法使用瀏覽器儲存空間，專案沒有儲存。請改用「匯出備份檔案」。',openError:'無法開啟這個專案。'},
  de:{save:'Projekt speichern',projects:'Meine Projekte',newProject:'Neu',projectName:'Projektname',saveNew:'Als neues Projekt speichern',saveNow:'Speichern',close:'Schließen',openProject:'Öffnen',rename:'Umbenennen',exportJson:'Sicherungsdatei exportieren',importJson:'Sicherungsdatei importieren',
    noProjects:'Noch keine gespeicherten Projekte. Mit „Projekt speichern“ erscheint das Poster hier und kann direkt weiterbearbeitet werden.',saved:'Gespeichert: ',opened:'Geöffnet: ',current:'Aktuelles Projekt: ',unsaved:'Neues, nicht gespeichertes Poster',untitled:'Poster ohne Namen',
    storageHint:'Projekte liegen nur in diesem Browser auf diesem Gerät und gehen beim Löschen der Browserdaten verloren. Wichtige Projekte bitte zusätzlich als Sicherungsdatei exportieren.',
    confirmDelete:'Dieses Projekt endgültig löschen? ',confirmDiscard:'Das aktuelle Poster hat nicht gespeicherte Änderungen, die verloren gehen. Fortfahren?',storageError:'Der Browserspeicher ist nicht verfügbar; das Projekt wurde nicht gespeichert. Bitte eine Sicherungsdatei exportieren.',openError:'Dieses Projekt konnte nicht geöffnet werden.'},
};
const pt=()=>PROJECT_TEXT[state.lang];

// List metadata is kept apart from project data so listing never loads every photo.
const projectStore={
  db:null,
  open(){
    if(!this.db)this.db=new Promise((resolve,reject)=>{
      const request=indexedDB.open('go-poster-studio',1);
      request.onupgradeneeded=()=>{request.result.createObjectStore('list',{keyPath:'id',autoIncrement:true});request.result.createObjectStore('data')};
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    }).catch(error=>{this.db=null;throw error});
    return this.db;
  },
  async run(mode,work){
    const db=await this.open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(['list','data'],mode);let result;
      // Report success only after the transaction is committed, so a full disk is an error.
      tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Storage failed'));
      work(tx.objectStore('list'),tx.objectStore('data'),value=>{result=value});
    });
  },
  list(){return this.run('readonly',(list,data,done)=>{list.getAll().onsuccess=e=>done(e.target.result.sort((a,b)=>b.updated-a.updated))})},
  get(id){return this.run('readonly',(list,data,done)=>{data.get(id).onsuccess=e=>done(e.target.result)})},
  // Omit id to create. Omit project to change only the metadata, e.g. to rename.
  put(entry,project){return this.run('readwrite',(list,data,done)=>{list.put(entry).onsuccess=e=>{const id=e.target.result;if(project)data.put(project,id);done(id)}})},
  remove(id){return this.run('readwrite',(list,data)=>{list.delete(id);data.delete(id)})},
};

let currentProject=null,savedSnapshot='',projectBusy=false;
const projectData=()=>({version:1,...state});
function markSaved(){savedSnapshot=JSON.stringify(state)}
const hasUnsavedChanges=()=>JSON.stringify(state)!==savedSnapshot;
const mayReplace=()=>!hasUnsavedChanges()||confirm(pt().confirmDiscard);
const suggestedName=()=>(state.fields.title||'').replace(/\s+/g,' ').trim().slice(0,80)||pt().untitled;
function showCurrentProject(){$('#projectName').textContent=currentProject?pt().current+currentProject.name:pt().unsaved}
function thumbnail(){
  // Render separately: the visible preview may still be waiting for a font.
  const full=el('canvas'),small=el('canvas');draw(full,1);small.width=168;small.height=238;
  const g=small.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(full,0,0,168,238);return small.toDataURL('image/jpeg',.8);
}
async function saveProject(name,asNew=false){
  if(projectBusy)return false;projectBusy=true;
  try{
    name=String(name).trim().slice(0,80)||pt().untitled;
    // Freeze the content first; typing during an asynchronous save must stay marked as unsaved.
    const snapshot=JSON.stringify(state),entry={name,updated:Date.now(),thumb:thumbnail()};
    if(currentProject&&!asNew)entry.id=currentProject.id;
    const id=await projectStore.put(entry,JSON.parse(JSON.stringify(projectData())));
    currentProject={id,name};savedSnapshot=snapshot;showCurrentProject();msg(pt().saved+name);
    navigator.storage?.persist?.().catch(()=>{});
    return true;
  }catch{msg(pt().storageError);return false}finally{projectBusy=false}
}
async function openProject(entry){
  if(projectBusy||!mayReplace())return false;projectBusy=true;
  try{await loadProject(await projectStore.get(entry.id));currentProject={id:entry.id,name:entry.name};showCurrentProject();msg(pt().opened+entry.name);return true}
  catch{msg(pt().openError);return false}finally{projectBusy=false}
}
function newProject(){
  if(!mayReplace())return false;
  const mode=languageMode();state=defaultState(state.lang);images.clear();currentProject=null;
  if(mode===state.lang)build();else changeLang(mode);
  markSaved();msg('');return true;
}
function projectButton(text,action,label){const b=el('button');b.type='button';b.textContent=text;if(label)b.setAttribute('aria-label',label);b.onclick=action;return b}
async function buildProjectList(){
  const root=$('#projectList');let entries;
  try{entries=await projectStore.list()}catch{root.replaceChildren();const p=el('p','muted');p.textContent=pt().storageError;root.append(p);return}
  root.replaceChildren();
  if(!entries.length){const p=el('p','muted');p.textContent=pt().noProjects;root.append(p)}
  for(const entry of entries){
    const row=el('div','project-row'+(entry.id===currentProject?.id?' active':'')),open=el('button','project-open'),img=el('img'),text=el('span'),name=el('strong'),date=el('small');
    const start=async()=>{if(await openProject(entry))$('#projectDialog').close()};
    open.type='button';img.src=entry.thumb;img.alt='';name.textContent=entry.name;
    date.textContent=new Date(entry.updated).toLocaleString({zh:'zh-CN',tw:'zh-HK',de:'de-DE'}[state.lang],{dateStyle:'medium',timeStyle:'short'});
    text.append(name,date);open.append(img,text);open.onclick=start;open.setAttribute('aria-label',pt().openProject+' '+entry.name);
    const actions=el('div','project-actions');
    actions.append(projectButton(pt().rename,async()=>{
      const next=prompt(pt().projectName,entry.name)?.trim().slice(0,80);if(!next||next===entry.name)return;
      try{await projectStore.put({...entry,name:next});if(entry.id===currentProject?.id){currentProject.name=next;showCurrentProject()}}catch{msg(pt().storageError)}
      buildProjectList();
    },pt().rename+' '+entry.name),projectButton(t().remove,async()=>{
      if(!confirm(pt().confirmDelete+entry.name))return;
      try{
        await projectStore.remove(entry.id);
        // The poster stays on screen, but it is no longer stored anywhere.
        if(entry.id===currentProject?.id){currentProject=null;savedSnapshot='';showCurrentProject()}
      }catch{msg(pt().storageError)}
      buildProjectList();
    },t().remove+' '+entry.name));
    row.append(open,actions);root.append(row);
  }
}
function buildProjectText(){
  document.querySelectorAll('[data-pt]').forEach(n=>n.textContent=pt()[n.dataset.pt]);showCurrentProject();
}
function initProjects(){
  const dialog=$('#projectDialog'),nameDialog=$('#saveDialog'),input=$('#saveName');
  const askName=()=>{input.value=currentProject?.name||suggestedName();nameDialog.showModal();input.select()};
  $('#save').onclick=()=>currentProject?saveProject(currentProject.name):askName();
  $('#saveNew').onclick=()=>{dialog.close();askName()};
  $('#saveForm').onsubmit=async e=>{e.preventDefault();if(await saveProject(input.value,true))nameDialog.close()};
  $('#cancelSave').onclick=()=>nameDialog.close();
  $('#projects').onclick=()=>{dialog.showModal();return buildProjectList()};
  $('#closeProjects').onclick=()=>dialog.close();
  $('#newProject').onclick=()=>{if(newProject())dialog.close()};
  $('#exportJson').onclick=()=>download(new Blob([JSON.stringify(projectData())],{type:'application/json'}),'go-poster-project.json');
  $('#importJson').onclick=()=>$('#projectFile').click();
  addEventListener('beforeunload',e=>{if(hasUnsavedChanges())e.preventDefault()});
  addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='s'){e.preventDefault();if(!document.querySelector('dialog[open]'))$('#save').onclick()}});
  markSaved();
}
