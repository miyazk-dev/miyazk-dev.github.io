'use strict';
(() => {
  const KEY = 'daytone-independent-v1';
  const FORMAT = 'daytone-independent-backup-v1';
  const modes = ['school','home'], themes=['midnight','soft'], days = ['日','月','火','水','木','金','土'];
  const $ = id => document.getElementById(id);
  const nowDate = () => new Date();
  const iso = (d = nowDate()) => {
    const n = x => String(x).padStart(2,'0');
    return d.getFullYear()+'-'+n(d.getMonth()+1)+'-'+n(d.getDate());
  };
  const timeOkay = x => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
  const dateOkay = x => {
    if (typeof x !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(x)) return false;
    const date = new Date(x+'T12:00:00');
    return Number.isFinite(date.getTime()) && iso(date) === x;
  };
  const textOkay = (x, n = 80) => typeof x === 'string' && x.trim().length > 0 && x.length <= n;
  const numOkay = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
  const mkId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const defaultTimer = () => ({status:'ready',subject:'自習',duration:1500,remaining:1500,end:0});
  const defaultGoals=()=>({school:60,home:90});
  const emptyData = () => ({mode:'school',theme:'midnight',goals:defaultGoals(),tasks:[],lessons:[],study:[],timer:defaultTimer()});
  const validate = (data, allowTimer=false) => {
    if (!data || typeof data !== 'object' || !modes.includes(data.mode) ||
        !['tasks','lessons','study'].every(k=>Array.isArray(data[k])&&data[k].length<=2000)) throw Error('対応していないデータ形式です。');
    const ids = new Set();
    const identity = x=>x&&textOkay(x.id,120)&&!ids.has(x.id)&&(ids.add(x.id),true);
    if (!data.tasks.every(x=>identity(x)&&textOkay(x.title)&&dateOkay(x.date)&&['課題','テスト','その他'].includes(x.kind)&&modes.includes(x.mode)&&typeof x.done==='boolean') ||
        !data.lessons.every(x=>identity(x)&&textOkay(x.title)&&numOkay(x.day,0,6)&&numOkay(x.period,1,12)&&timeOkay(x.start)&&modes.includes(x.mode)) ||
        !data.study.every(x=>identity(x)&&textOkay(x.subject)&&dateOkay(x.date)&&numOkay(x.minutes,1,1440)&&modes.includes(x.mode))) throw Error('データに無効な値が含まれています。');
    // Explicit field projection prevents untrusted imported properties from affecting the app.
    const out={mode:data.mode,theme:themes.includes(data.theme)?data.theme:'midnight',
      goals:Object.fromEntries(modes.map(mode=>[mode,numOkay(data.goals?.[mode],5,1440)?data.goals[mode]:defaultGoals()[mode]])),
      tasks:data.tasks.map(({id,title,date,kind,mode,done})=>({id,title,date,kind,mode,done})),
      lessons:data.lessons.map(({id,title,day,period,start,mode})=>({id,title,day,period,start,mode})),
      study:data.study.map(({id,subject,date,minutes,mode})=>({id,subject,date,minutes,mode})),
      timer:defaultTimer()};
    const timer=data.timer;
    if (allowTimer && timer && ['ready','running','paused','done'].includes(timer.status) && textOkay(timer.subject) &&
        numOkay(timer.duration,60,10800)&&numOkay(timer.remaining,0,timer.duration)&&Number.isFinite(timer.end)&&timer.end>=0&&
        (timer.mode===undefined||modes.includes(timer.mode))) {
      out.timer={status:timer.status,subject:timer.subject,duration:timer.duration,remaining:timer.remaining,end:timer.end,mode:timer.mode||data.mode};
    }
    return out;
  };
  let state=emptyData(), storage=false, storageError=false, raw;
  try {
    raw=localStorage.getItem(KEY);
    if (raw) {
      const saved=JSON.parse(raw);
      if (saved.format===FORMAT && saved.consent===true) { state=validate(saved.data,true);storage=true; }
    }
  } catch { storageError=true; }
  let view='today', chosenDay=nowDate().getDay(), edit=null, toastTimeout;
  let lastDate=iso();
  const persist=()=> {
    if(!storage)return true;
    try {localStorage.setItem(KEY,JSON.stringify({format:FORMAT,consent:true,data:state}));storageError=false;return true;}
    catch {storageError=true;notice('端末の保存領域が利用できません。バックアップで記録を保管してください。');return false;}
  };
  function notice(message) {
    clearTimeout(toastTimeout);
    $('toast').textContent=message;$('toast').hidden=false;
    toastTimeout=setTimeout(()=>$('toast').hidden=true,3500);
  }
  const el=(tag,text,cls)=>{
    const x=document.createElement(tag);
    if(text!==undefined)x.textContent=text;
    if(cls)x.className=cls;
    return x;
  };
  function clickButton(text,fn,cls,aria) {
    const x=el('button',text,cls);x.type='button';
    if(aria)x.setAttribute('aria-label',aria);
    x.addEventListener('click',fn);return x;
  }
  function filtered(kind){return state[kind].filter(x=>x.mode===state.mode);}
  function setMode(mode) {
    if(!modes.includes(mode))return;
    state.mode=mode;persist();render();
  }
  function selectView(next,focus=true) {
    if(!['today','plan','focus','settings'].includes(next))return;
    view=next;
    document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!=='view-'+next);
    document.querySelectorAll('[data-view]').forEach(x=>{
      if(x.dataset.view===next)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');
    });
    render();
    if(focus){$('main').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
  }
  const sortedTasks=()=>filtered('tasks').sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'ja'));
  const sortedLessons=day=>filtered('lessons').filter(x=>x.day===day).sort((a,b)=>a.period-b.period||a.start.localeCompare(b.start));
  const labelDate=d=>{if(d===iso())return '今日';const next=nowDate();next.setDate(next.getDate()+1);if(d===iso(next))return '明日';return d.replace(/-/g,'/');};
  function taskRow(t){
    const li=el('li',undefined,'item-row'+(t.done?' item-done':''));
    const check=clickButton(t.done?'✓':'○',()=>{
      t.done=!t.done;persist();render();
      notice(t.done?'完了しました':'未完了に戻しました');
    },'task-check',t.title+(t.done?'を未完了にする':'を完了する'));
    check.setAttribute('aria-pressed',String(t.done));
    const content=el('div',undefined,'item-main');content.append(el('strong',t.title));
    const description=el('small');
    description.append(el('span',t.kind,'badge'+(t.kind==='テスト'?' test':'')));
    description.append(document.createTextNode(labelDate(t.date)+' が期限'));
    if(!t.done&&t.date<iso())description.append(el('span','期限超過','badge overdue'));
    content.append(description);
    li.append(check,content,rowButtons('task',t.id,t.title));
    return li;
  }
  function lessonRow(t){
    const li=el('li',undefined,'item-row'),content=el('div',undefined,'item-main');
    content.append(el('strong',t.period+'限　'+t.title),el('small',t.start+' 開始'));
    li.append(content,rowButtons('lesson',t.id,t.title));return li;
  }
  function studyRow(t){
    const li=el('li',undefined,'item-row'),content=el('div',undefined,'item-main');
    content.append(el('strong',t.subject+'　'+t.minutes+'分'),el('small',labelDate(t.date)));
    li.append(content,rowButtons('study',t.id,t.subject));return li;
  }
  const types={task:'tasks',lesson:'lessons',study:'study'};
  const names={task:'予定',lesson:'時間割',study:'学習記録'};
  function rowButtons(kind,id,name) {
    const buttons=el('div',undefined,'item-buttons');
    buttons.append(clickButton('編集',()=>openEditor(kind,id),'',name+'を編集'),
      clickButton('削除',()=>{
        if(!confirm(name+'を削除しますか？'))return;
        state[types[kind]]=state[types[kind]].filter(x=>x.id!==id);persist();render();notice('削除しました。');
      },'delete',name+'を削除'));
    return buttons;
  }
  function fillList(id, items, row, emptyMessage) {
    const list=$(id);list.replaceChildren();
    if(!items.length){list.append(el('li',emptyMessage,'empty'));return;}
    const frag=document.createDocumentFragment();
    for(const item of items)frag.append(row(item));
    list.append(frag);
  }
  function minutesFor(data,date,mode){
    return data.study.filter(x=>x.date===date&&x.mode===mode).reduce((sum,x)=>sum+x.minutes,0);
  }
  function goalMetrics(data,date,mode){
    const goal=data.goals?.[mode]||defaultGoals()[mode],minutes=minutesFor(data,date,mode);
    return {goal,minutes,percent:Math.min(100,Math.round(minutes/goal*100))};
  }
  function nextTest(data,today,mode){
    const test=data.tasks.filter(x=>x.mode===mode&&x.kind==='テスト'&&!x.done&&x.date>=today)
      .sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'ja'))[0];
    if(!test)return null;
    // Calendar day difference by UTC civil dates so daylight-saving changes cannot skew the count.
    return {...test,days:Math.round((Date.parse(test.date+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000)};
  }
  function weeklyRecords(data,endDate,mode){
    const end=new Date(endDate+'T12:00:00');
    return Array.from({length:7},(_,i)=>{
      const date=new Date(end);date.setDate(date.getDate()-6+i);
      return {date:iso(date),day:days[date.getDay()],minutes:minutesFor(data,iso(date),mode),current:i===6};
    });
  }
  function renderInsights(date){
    const metric=goalMetrics(state,date,state.mode);
    const progress=$('goal-progress');progress.max=metric.goal;progress.value=Math.min(metric.minutes,metric.goal);
    $('goal-progress-label').textContent=metric.percent===100?'目標達成！ '+metric.minutes+'/'+metric.goal+'分':'目標 '+metric.goal+'分 · '+metric.percent+'%';
    const test=nextTest(state,date,state.mode);
    $('next-test-title').textContent=test?test.title:'テストの予定がありません';
    $('next-test-date').textContent=test?test.date.replace(/-/g,'/')+' が予定日':'予定からテストを登録できます。';
    $('next-test-count').textContent=test?(test.days===0?'今日':test.days===1?'明日':test.days+'日'):'—';
    $('next-test-count').setAttribute('aria-label',test?(test.days===0?'今日が予定日':'テストまであと'+test.days+'日'):'テスト未登録');
    const week=weeklyRecords(state,date,state.mode),max=Math.max(1,...week.map(x=>x.minutes));
    $('weekly-total').textContent='計 '+week.reduce((sum,x)=>sum+x.minutes,0)+'分';
    const chart=$('weekly-chart');chart.replaceChildren();
    for(const day of week){
      const column=el('div',undefined,'week-column'+(day.current?' current':''));
      const value=el('span',day.minutes+'分','week-value');
      const track=el('div',undefined,'week-track');const bar=el('span',undefined,'week-bar');
      bar.style.height=(day.minutes/max*100)+'%';track.append(bar);track.setAttribute('aria-hidden','true');
      const label=el('span',day.day+' '+day.date.slice(5).replace('-','/'),'week-day');
      column.append(value,track,label);chart.append(column);
    }
    // Synchronize the settings form unless the user is currently editing a goal.
    for(const mode of modes){const input=$('goal-'+mode);if(document.activeElement!==input)input.value=String(state.goals[mode]);}
  }
  function stat(id,n,suffix){
    $(id).replaceChildren(document.createTextNode(String(n)),el('span',' '+suffix));
  }
  function render() {
    document.documentElement.dataset.theme=state.theme||'midnight';
    const themeMeta=document.querySelector('meta[name=theme-color]');if(themeMeta)themeMeta.setAttribute('content',state.theme==='soft'?'#eef1eb':'#101925');
    document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===state.theme)));
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));
    $('stat-mode').textContent=state.mode==='school'?'学校モード':'自宅モード';
    const tasks=sortedTasks(), today=iso(), weekday=nowDate().getDay();
    const outstanding=tasks.filter(t=>!t.done);
    stat('stat-tasks',outstanding.length,'件');
    stat('stat-study',filtered('study').filter(t=>t.date===today).reduce((sum,t)=>sum+t.minutes,0),'分');
    stat('stat-lessons',sortedLessons(weekday).length,'科目');
    renderInsights(today);
    fillList('today-tasks',outstanding.slice(0,5),taskRow,'まだ予定がありません。');
    fillList('today-lessons',sortedLessons(weekday),lessonRow,'時間割はまだ登録されていません。');
    const filter=$('task-filter').value;
    fillList('plan-tasks',tasks.filter(t=>filter==='all'||(filter==='done'?t.done:!t.done)),taskRow,'該当する予定はありません。');
    document.querySelectorAll('#day-chips button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.day===chosenDay)));
    fillList('plan-lessons',sortedLessons(chosenDay),lessonRow,'この曜日に登録された時間割はありません。');
    const study=filtered('study').sort((a,b)=>b.date.localeCompare(a.date));
    $('study-total').textContent='累計 '+study.reduce((sum,t)=>sum+t.minutes,0)+'分（'+study.length+'件）';
    fillList('study-list',study,studyRow,'集中タイマーを完了するか、手動で記録できます。');
    $('storage-banner').hidden=storage;
    $('storage-state').textContent=storage?(storageError?'保存に失敗しました。バックアップをお勧めします。':'保存が許可されています。'):'保存は許可されていません。画面を閉じると記録は消えます。';
    $('storage-toggle').textContent=storage?'保存を停止する':'保存を許可';
    tickTimer();
  }
  function field(label, name, kind, value, opts={}) {
    const l=el('label',label),input=kind==='select'?el('select'):el('input');
    input.name=name;input.id='edit-'+name;input.required=true;
    if(kind==='select') {
      for(const [val,caption] of opts.options){const option=el('option',caption);option.value=val;input.append(option);}
    }else{input.type=kind;for(const [attr,val] of Object.entries(opts))input.setAttribute(attr,val);}
    input.value=String(value);l.append(input);return l;
  }
  function openEditor(kind,id) {
    if(!types[kind])return;
    const old=state[types[kind]].find(t=>t.id===id);
    if(id&&!old)return;
    edit={kind,id:id||null,mode:old?.mode||state.mode};
    $('edit-title').textContent=names[kind]+(old?'を編集':'を追加');
    const f=$('form-fields');f.replaceChildren();
    if(kind==='task'){
      f.append(field('内容','title','text',old?.title||'',{maxlength:'80',placeholder:'例：物理のレポート'}),
        field('種別','kind','select',old?.kind||'課題',{options:['課題','テスト','その他'].map(x=>[x,x])}),
        field('期限','date','date',old?.date||iso()));
    }else if(kind==='lesson'){
      f.append(field('科目','title','text',old?.title||'',{maxlength:'80',placeholder:'例：情報技術'}),
        field('曜日','day','select',old?.day??chosenDay,{options:days.map((x,i)=>[i,x+'曜日'])}),
        field('時限','period','number',old?.period??1,{min:'1',max:'12'}),
        field('開始時刻','start','time',old?.start||'08:50'));
    }else {
      f.append(field('教科・内容','subject','text',old?.subject||'',{maxlength:'80',placeholder:'例：数学'}),
        field('学習日','date','date',old?.date||iso()),field('学習分数','minutes','number',old?.minutes||25,{min:'1',max:'1440'}));
    }
    f.append(field('モード','mode','select',edit.mode,{options:[['school','学校'],['home','自宅']]}));
    $('edit-dialog').showModal();
    f.querySelector('input,select')?.focus();
  }
  $('edit-form').addEventListener('submit',event=>{
    event.preventDefault();if(!edit)return;
    const fields=Object.fromEntries(new FormData(event.target));
    const {kind,id}=edit,collection=state[types[kind]];
    const old=collection.find(x=>x.id===id), obj={id:id||mkId(),mode:fields.mode};
    if(kind==='task')Object.assign(obj,{title:fields.title.trim(),date:fields.date,kind:fields.kind,done:old?.done||false});
    else if(kind==='lesson')Object.assign(obj,{title:fields.title.trim(),day:+fields.day,period:+fields.period,start:fields.start});
    else Object.assign(obj,{subject:fields.subject.trim(),date:fields.date,minutes:+fields.minutes});
    const candidate={...state,[types[kind]]:[...collection.filter(x=>x.id!==id),obj]};
    try{state=validate(candidate,true);}catch(e){notice(e.message);return;}
    persist();$('edit-dialog').close();edit=null;render();notice('保存しました。');
  });
  const dismiss=()=>{$('edit-dialog').close();edit=null;};
  $('dialog-close').addEventListener('click',dismiss);
  $('dialog-cancel').addEventListener('click',dismiss);
  $('edit-dialog').addEventListener('cancel',()=>{edit=null;});
  document.querySelectorAll('[data-theme-choice]').forEach(b=>b.addEventListener('click',()=>{if(!themes.includes(b.dataset.themeChoice))return;state.theme=b.dataset.themeChoice;persist();render();}));
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>selectView(b.dataset.view)));
  document.querySelectorAll('[data-jump]').forEach(b=>b.addEventListener('click',()=>selectView(b.dataset.jump)));
  document.querySelectorAll('[data-add]').forEach(b=>b.addEventListener('click',()=>{if(view==='today'&&b.dataset.add==='lesson')chosenDay=nowDate().getDay();openEditor(b.dataset.add);}));
  [1,2,3,4,5,6,0].forEach(d=>{
    const b=clickButton(days[d],()=>{chosenDay=d;render();},'',days[d]+'曜日');b.dataset.day=d;$('day-chips').append(b);
  });
  $('task-filter').addEventListener('change',render);
  function enableStorage(){
    storage=true;
    if(!persist()){storage=false;render();return;}
    render();notice('端末への保存を有効にしました。');
  }
  $('goal-form').addEventListener('submit',event=>{
    event.preventDefault();
    const goals=Object.fromEntries(modes.map(mode=>[mode,+$('goal-'+mode).value]));
    if(!modes.every(mode=>numOkay(goals[mode],5,1440))){notice('目標は5〜1440分で入力してください。');return;}
    state.goals=goals;persist();render();notice('学習目標を更新しました。');
  });
  $('enable-storage').addEventListener('click',enableStorage);
  $('storage-toggle').addEventListener('click',()=>{
    if(!storage){enableStorage();return;}
    if(!confirm('端末内に保存されたこのアプリの記録を削除します。現在の画面では引き続き使えます。保存を停止しますか？'))return;
    try{localStorage.removeItem(KEY);storage=false;storageError=false;}catch{notice('保存の停止に失敗しました。');return;}
    render();notice('端末内保存を停止しました。');
  });
  $('backup').addEventListener('click',()=>{
    const {mode,theme,goals,tasks,lessons,study}=state;
    const blob=new Blob([JSON.stringify({format:FORMAT,data:{mode,theme,goals,tasks,lessons,study}},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download='study-dashboard-'+iso()+'.json';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    notice('バックアップを用意しました。');
  });
  $('import-trigger').addEventListener('click',()=>$('import-file').click());
  $('import-file').addEventListener('change',async()=>{
    const file=$('import-file').files?.[0];$('import-file').value='';if(!file)return;
    try{
      if(file.size>2_000_000)throw Error('ファイルが大きすぎます。');
      const doc=JSON.parse(await file.text());
      if(doc.format!==FORMAT)throw Error('このアプリのバックアップではありません。');
      const data=validate(doc.data);
      if(!confirm('現在のこのアプリデータをバックアップの内容で置き換えますか？'))return;
      state=data;persist();syncTimerInputs();render();notice('バックアップを復元しました。');
    }catch(e){notice('読み込みできません：'+e.message);}
  });
  $('clear-data').addEventListener('click',()=>{
    if(!confirm('このアプリの予定、時間割、学習記録をすべて消去しますか？旧版には影響しません。'))return;
    state=emptyData();persist();syncTimerInputs();render();notice('記録を消去しました。');
  });
  function displayClock() {
    const d=nowDate();
    $('clock').textContent=new Intl.DateTimeFormat('ja-JP',{hour:'2-digit',minute:'2-digit',hour12:false}).format(d);
    $('clock').dateTime=d.toISOString();
    $('today-date').textContent=new Intl.DateTimeFormat('ja-JP',{month:'long',day:'numeric',weekday:'long'}).format(d);
    $('day-label').textContent=d.getFullYear()+'年　'+days[d.getDay()]+'曜日';
    const date=iso();if(lastDate!==date){lastDate=date;chosenDay=d.getDay();render();}
  }
  function syncTimerInputs(){
    $('timer-subject').value=state.timer.subject;$('timer-minutes').value=String(state.timer.duration/60);
  }
  function tickTimer(){
    const t=state.timer;
    if(t.status==='running'){
      t.remaining=Math.max(0,Math.ceil((t.end-Date.now())/1000));
      if(t.remaining===0){
        t.status='done';t.end=0;
        state.study.push({id:mkId(),subject:t.subject,date:iso(),minutes:Math.round(t.duration/60),mode:t.mode||state.mode});
        persist();render();notice('集中時間を記録しました。');return;
      }
    }
    const m=String(Math.floor(t.remaining/60)).padStart(2,'0'),s=String(t.remaining%60).padStart(2,'0');
    $('timer-display').textContent=m+':'+s;
    $('timer-state').textContent=({ready:'準備',running:'集中中',paused:'一時停止',done:'完了'})[t.status];
    $('timer-ring').style.setProperty('--arc',((t.duration-t.remaining)/t.duration*100)+'%');
    $('timer-start').disabled=t.status==='running';
    $('timer-start').textContent=t.status==='paused'?'再開':t.status==='done'?'もう一度':'開始';
    $('timer-pause').disabled=t.status!=='running';
    $('timer-reset').disabled=t.status==='ready';
    for(const id of ['timer-minutes','timer-subject'])$(id).disabled=['running','paused'].includes(t.status);
  }
  function resetTimerFields(){
    const subject=$('timer-subject').value.trim();
    const minutes=+$('timer-minutes').value;
    if(!textOkay(subject)||!numOkay(minutes,1,180)){notice('教科名と1〜180分の集中時間を入力してください。');return false;}
    state.timer={status:'ready',subject,duration:minutes*60,remaining:minutes*60,end:0,mode:state.mode};
    return true;
  }
  $('timer-minutes').addEventListener('change',()=>{if(resetTimerFields()){persist();tickTimer();}});
  $('timer-subject').addEventListener('change',()=>{if(resetTimerFields()){persist();tickTimer();}});
  $('timer-start').addEventListener('click',()=>{
    if(state.timer.status!=='paused'&&!resetTimerFields())return;
    const t=state.timer;t.status='running';t.end=Date.now()+t.remaining*1000;persist();tickTimer();
  });
  $('timer-pause').addEventListener('click',()=>{
    tickTimer();if(state.timer.status!=='running')return;
    state.timer.status='paused';state.timer.end=0;persist();tickTimer();
  });
  $('timer-reset').addEventListener('click',()=>{
    if(['running','paused'].includes(state.timer.status)&&!confirm('途中のタイマーをリセットしますか？'))return;
    const {subject,duration}=state.timer;
    state.timer={status:'ready',subject,duration,remaining:duration,end:0,mode:state.mode};syncTimerInputs();persist();tickTimer();
  });
  function connection(){ $('connection').textContent=navigator.onLine?'オンライン':'オフライン';$('connection').classList.toggle('offline',!navigator.onLine);}
  window.addEventListener('online',connection);window.addEventListener('offline',connection);
  if('serviceWorker'in navigator&&location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(()=>{});
  syncTimerInputs();displayClock();connection();render();
  setInterval(displayClock,1000);setInterval(tickTimer,250);
})();
