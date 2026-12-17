/* Strength Tracker mobile UI, no frameworks or external services. */
(function app(){
'use strict';
const M=StrengthModel,$=id=>document.getElementById(id);
const KEY='strength-tracker-free-v3',OLD='strength-tracker-pwa-1';
const APP_VERSION='2.14';
let db=M.freshDb(),blocked=false,persist=true;
try{
 let raw=localStorage.getItem(KEY);
 if(raw){let v=JSON.parse(raw);if(!M.validDb(v))throw Error('invalid');db=v;}
 else{let old=localStorage.getItem(OLD);if(old)db=M.migrate(JSON.parse(old));}
}catch(e){persist=false;blocked=true;}
if(!blocked)db.drafts.forEach(s=>M.refreshChestDraft(s));
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(n);
const date=d=>d?.split('-').reverse().join('/')||'';
const count=s=>M.doneCount(s),total=s=>M.totalCount(s);
const active=()=>db.drafts.find(s=>s.id===db.activeId)||null;
let tab='home',filterHistory='all',filterProgress='all',period=0,progressExercise='',metric='load',selectedHistory=null,collapsed=new Set(),pickerTab='recent',sound=null,notified=null;
function save(){
 try{if(blocked)throw Error();localStorage.setItem(KEY,JSON.stringify(db));persist=true;}catch(e){persist=false;}
 $('storageWarning').hidden=persist;
 $('storageWarning').textContent=blocked?'Archivio precedente non leggibile. Nessun dato esistente è stato sovrascritto. Esporta i nuovi dati.':'Salvataggio locale non disponibile. Esporta un backup prima di chiudere.';
 $('workoutWarning').hidden=persist;$('workoutWarning').textContent=$('storageWarning').textContent;
 return persist;
}
function notice(text){let ids=['toast','workoutNotice','pickerNotice','setNotice','detailNotice'];for(let id of ids)$(id).hidden=true;let id=$('setDialog').open?'setNotice':$('pickerDialog').open?'pickerNotice':$('detailDialog').open?'detailNotice':$('workoutDialog').open?'workoutNotice':'toast';$(id).textContent=text;$(id).hidden=false;clearTimeout(notice.t);notice.t=setTimeout(()=>$(id).hidden=true,2800);}
const icon=(name)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${
({home:'<path d="m3 10 9-7 9 7M5 9v12h14V9M10 21v-7h4v7"/>',workout:'<path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/>',history:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 18h2"/>',progress:'<path d="M4 20V4m0 16h16M8 15l4-5 4 2 4-6"/>',plus:'<path d="M12 5v14M5 12h14"/>',arrow:'<path d="m9 18 6-6-6-6"/>',back:'<path d="m15 18-6-6 6-6"/>',check:'<path d="m5 12 4 4L19 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',save:'<path d="M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6"/>',settings:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="17" r="2" fill="currentColor"/>'})[name]||''}</svg>`;
const action=(a,label,cls='secondary',more='')=>`<button class="${cls}" data-action="${a}" ${more}>${label}</button>`;
const tags=s=>{let gs=M.groupsFor(s);return gs.length?`<div class="chips">${gs.map(g=>`<span class="chip">${escape(g.group)}</span>`).join('')}</div>`:'';};
const cardTitle=s=>escape(M.titleFor(s));
const sortedHistory=()=>db.history.slice().sort((a,b)=>b.date.localeCompare(a.date)||(b.finishedAt||0)-(a.finishedAt||0));
function setTab(t){
 tab=t;$('nav').querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===t?'page':'false'));
 document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==t+'View');
 renderViews();window.scrollTo(0,0);
}
function draftCard(s){
 let n=count(s),t=total(s),pct=t?Math.round(100*n/t):0;
 let next=s.exercises.find(e=>e.sets.some(x=>x.status==='pending'));
 return `<div class="card hero"><div class="row"><span class="kicker">SESSIONE IN CORSO</span><span class="muted">${date(s.date)}</span></div><h2>${cardTitle(s)}</h2>${tags(s)}<p class="muted">${s.exercises.length} esercizi · ${n}/${t} serie</p><div class="progressbar"><i style="width:${pct}%"></i></div>${next?`<p class="small">Prossimo: ${escape(next.name)}</p>`:''}${action('resume','Riprendi allenamento '+icon('arrow'),'primary wide',`data-id="${escape(s.id)}"`)}${action('discard','Annulla bozza','quiet small',`data-id="${escape(s.id)}"`)}</div>`;
}
function historyCard(s){
 return `<button class="history-card" data-action="history-detail" data-id="${escape(s.id)}"><div class="row"><div><div class="kicker">${date(s.date)}</div><strong>${cardTitle(s)}</strong></div>${icon('arrow')}</div>${tags(s)}<div class="muted">${s.exercises.filter(e=>e.sets.some(M.isDone)).length} esercizi · ${M.workingCount(s)} serie allenanti</div></button>`;
}
function renderHome(){
 let a=active(),others=db.drafts.filter(x=>x.id!==a?.id),last=sortedHistory()[0],week=M.progress(db.history,'all',7);
 $('homeContent').innerHTML=`<div class="page-head"><div class="kicker">IL TUO TRAINING LOG</div><h1>Strength<span>.</span></h1><p class="muted">Forza, un allenamento alla volta.</p></div>
 <div class="stat-grid two"><div class="card stat"><span>Ultimi 7 giorni</span><strong>${week.sessionCount}</strong><small>allenamenti</small></div><div class="card stat"><span>Serie allenanti</span><strong>${week.totalSets}</strong><small>ultimi 7 giorni</small></div></div>
 ${a?draftCard(a):`<div class="card hero"><span class="kicker">ALLENAMENTO LIBERO</span><h2>Inizia quando vuoi.</h2><p class="muted">Aggiungi gli esercizi e registra le serie. I carichi consigliati si adattano al tuo storico e alla prestazione di oggi.</p>${action('new',icon('plus')+' Inizia allenamento','primary wide')}</div>`}
 ${a?action('new',icon('plus')+' Nuovo allenamento','secondary wide'):''}
 ${action('session-patch','Importa aggiornamento sessione','secondary wide','style="margin-top:8px"')}
 <div class="card hero"><span class="kicker">SCHEDA AGGIORNATA</span><h2>Petto · Strength &amp; Power</h2><p class="muted">4 esercizi · 14 serie allenanti + 6 avvicinamenti.</p><p style="margin-top:8px;font-weight:650">Avvicinamento panca: 60 / 70 / 80 kg</p><p class="muted">Panca: 85 / 85 / 87,5 / 87,5 kg</p><p class="muted">Dead Stop: 80 kg totali (40/lato); avvicinamenti 50 e 70 kg totali.</p>${action('chest-preset',icon('workout')+' Apri scheda petto','primary wide')}${action('bench-entry-home','Importa panca al multipower','secondary wide','style="margin-top:8px"')}${action('smith-entry-home','Importa Dead Stop multipower','secondary wide','style="margin-top:8px"')}${db.drafts.some(x=>x.preset==='chest-strength')?action('chest-new','Crea nuova scheda aggiornata','secondary wide','style="margin-top:8px"'):''}</div>
 ${others.length?'<h2 class="section-title">Altre sessioni in corso</h2>'+others.map(draftCard).join(''):''}
 <div class="row section-title"><h2>Ultima sessione</h2>${action('go-history','Vedi tutto','quiet small')}</div>
 ${last?historyCard(last)+action('repeat','Ripeti questa scheda','secondary wide',`data-id="${escape(last.id)}"`):'<div class="empty">Nessun allenamento concluso. Il tuo storico inizierà qui.</div>'}
 <details class="card settings-card" id="iosTimerSetup"><summary><strong>Timer iPhone · schermata di blocco</strong></summary><p class="muted" style="margin:10px 0">Configurazione una tantum. Il timer nativo di Orologio continua anche quando chiudi Strength o blocchi l'iPhone.</p><ol class="ios-setup-list"><li>Apri Comandi Rapidi e crea un nuovo comando chiamato <strong>Strength Timer</strong>.</li><li>Aggiungi l'azione <strong>Ottieni numeri dall'input</strong> e imposta come input <strong>Input comando rapido</strong>.</li><li>Aggiungi <strong>Avvia timer</strong>. Nel campo durata seleziona la variabile <strong>Numeri</strong> ottenuta sopra, con unità <strong>secondi</strong>.</li><li>Salva il comando e prova il pulsante qui sotto.</li></ol><div class="actions">${action('open-shortcuts','Apri Comandi Rapidi','secondary small')}${action('test-native-timer','Prova 10 secondi','secondary small')}</div><p class="muted small">Durante un recupero, tocca Timer iPhone. Il conto alla rovescia di Orologio è indipendente: annulla o modifica il timer anche in Orologio quando usi Stop o +30s nella PWA. La richiesta non conferma automaticamente l'avvio.</p></details>
 <div class="card settings-card"><div class="row"><h3>Backup e dati</h3>${icon('settings')}</div><p class="muted">I dati rimangono su questo dispositivo. Il backup ti permette di conservarli o spostarli.</p><div class="actions">${action('export','Esporta JSON')}${action('import','Importa JSON')}</div></div>`;
}
function groupsRecorded(){return M.categories.filter(g=>db.history.some(s=>M.groupsFor(s).some(x=>x.group===g)));}
function groupOptions(selected){return `<option value="all" ${selected==='all'?'selected':''}>Tutti i gruppi</option>`+groupsRecorded().map(g=>`<option value="${escape(g)}" ${selected===g?'selected':''}>${escape(g)}</option>`).join('');}
function renderHistory(){
 if(filterHistory!=='all'&&!groupsRecorded().includes(filterHistory))filterHistory='all';
 let list=sortedHistory().filter(s=>filterHistory==='all'||M.groupsFor(s).some(g=>g.group===filterHistory));
 $('historyContent').innerHTML=`<div class="page-head"><div class="kicker">DIARIO</div><h1>Storico</h1><p class="muted">Le sedute che hai realmente concluso.</p></div>${action('session-patch','Importa aggiornamento sessione','secondary wide','style="margin-bottom:10px"')}<select id="historyFilter" aria-label="Filtra storico">${groupOptions(filterHistory)}</select>
 ${list.length?list.map(historyCard).join(''):'<div class="empty">Nessuna sessione per questo filtro.</div>'}`;
}
function barRows(points,kind){
 let max=Math.max(1,...points.map(p=>kind==='load'?p.kg:kind==='volume'?p.volume:p.count));
 return `<div class="bar-list">${points.map(p=>{let v=kind==='load'?p.kg:kind==='volume'?p.volume:p.count;return `<div class="bar-row"><div class="row"><span class="muted">${date(p.date).slice(0,5)}</span><strong>${fmt(v)}${kind==='frequency'?'': ' kg'}${kind==='load'?` × ${p.reps}`:''}</strong></div><div class="progressbar"><i style="width:${100*v/max}%"></i></div></div>`}).join('')}</div>`;
}
function renderProgress(){
 if(filterProgress!=='all'&&!groupsRecorded().includes(filterProgress))filterProgress='all';
 let p=M.progress(db.history,filterProgress,period),e=p.exercises.find(x=>x.key===progressExercise);
 if(!e&&p.exercises.length){e=p.exercises[0];progressExercise=e.key;}
 let allGroups=M.progress(db.history,'all',period),top=Math.max(1,...allGroups.groups.map(g=>g.sets));
 $('progressContent').innerHTML=`<div class="page-head"><div class="kicker">EVOLUZIONE</div><h1>Progressi</h1><p class="muted">Solo dati effettivi. Le serie di avvicinamento non entrano nelle statistiche.</p></div>
 <div class="segments" role="group" aria-label="Periodo">${[[0,'Tutto'],[7,'7 gg'],[30,'30 gg'],[90,'90 gg']].map(([n,l])=>action('period',l,period===n?'selected':'',`data-period="${n}"`)).join('')}</div>
 <select id="progressFilter" aria-label="Gruppo muscolare">${groupOptions(filterProgress)}</select>
 <div class="stat-grid three"><div class="card stat"><span>Sessioni</span><strong>${p.sessionCount}</strong></div><div class="card stat"><span>Serie</span><strong>${p.totalSets}</strong></div><div class="card stat"><span>Volume kg</span><strong>${fmt(p.totalVolume)}</strong></div></div>
 ${allGroups.groups.length?`<div class="card"><h3>Gruppi allenati</h3><p class="muted">Serie allenanti per gruppo primario</p><div class="bar-list">${allGroups.groups.map(g=>`<button class="group-bar" data-action="group-progress" data-group="${escape(g.group)}"><div class="row"><strong>${escape(g.group)}</strong><span>${g.sets}</span></div><div class="progressbar"><i style="width:${100*g.sets/top}%"></i></div></button>`).join('')}</div></div>`:''}
 ${e?`<div class="card"><div class="row"><h3>Andamento esercizio</h3></div><select id="exerciseFilter" aria-label="Seleziona esercizio">${p.exercises.map(x=>`<option value="${escape(x.key)}" ${x.key===e.key?'selected':''}>${escape(x.name)}</option>`).join('')}</select><div class="stat-grid two compact"><div><span class="muted">Record nel periodo</span><strong>${e.pr?fmt(e.pr.kg)+' kg × '+e.pr.reps:'—'}</strong>${e.pr?`<small>RIR ${e.pr.rir} · ${date(e.pr.date)}</small>`:''}</div><div><span class="muted">Volume registrato</span><strong>${fmt(e.volume)} kg</strong><small>${e.sets} serie</small></div></div><div class="segments">${action('metric','Carico massimo',metric==='load'?'selected':'','data-metric="load"')}${action('metric','Volume',metric==='volume'?'selected':'','data-metric="volume"')}</div>
 ${e.points.length?barRows(e.points.slice(-12),metric):''}<p class="muted small">Ultime ${Math.min(e.points.length,12)} sessioni registrate nel periodo. Il record è il carico più alto, non un massimale stimato.</p><details class="exercise-options"><summary>Serie effettive per sessione</summary>${e.sessions.slice(-12).reverse().map(v=>`<div class="card"><span class="kicker">${date(v.date)}</span>${v.sets.map((x,j)=>`<div class="logged-set"><span>S${j+1}</span><strong>${fmt(x.kg)} kg × ${x.reps}</strong><span>RIR ${x.rir}</span><span>${x.actual!=null?x.actual:x.rest}s ${x.actual!=null?'mis.':'prev.'}</span></div>`).join('')}</div>`).join('')}</details></div>
 <div class="card"><h3>Record per esercizio</h3>${p.exercises.map(x=>`<button class="record-row" data-action="exercise-progress" data-key="${escape(x.key)}"><div><strong>${escape(x.name)}</strong><small>${escape(x.group)} · ${x.sets} serie</small></div><div class="right"><strong>${x.pr?fmt(x.pr.kg)+' kg':'—'}</strong><small>${x.pr?'× '+x.pr.reps+' · RIR '+x.pr.rir:''}</small></div></button>`).join('')}</div>`:'<div class="empty">Completa un allenamento con almeno una serie allenante per vedere i progressi.</div>'}
 ${p.weekly.length?`<div class="card"><h3>Frequenza settimanale</h3><p class="muted">Sedute concluse nel periodo · settimana dal lunedì</p>${barRows(p.weekly.slice(-12),'frequency')}</div>`:''}
 <p class="muted small">Volume = kg × ripetizioni delle serie allenanti. Confronta carichi dello stesso esercizio e macchinario; 0 kg a corpo libero non contribuisce al volume.</p>`;
}
function renderViews(){renderHome();renderHistory();renderProgress();tick();}
function nextSet(s){for(let e of s.exercises)for(let x of e.sets)if(x.status==='pending')return {e,x};return null;}
function renderSession(){
 const s=active();if(!s)return;
 const n=count(s),t=total(s),next=nextSet(s);
 $('workoutName').textContent=M.titleFor(s);$('sessionDate').value=s.date;
 $('sessionTitle').value=s.title;$('sessionNote').value=s.note;
 $('sessionMeta').textContent=`${s.exercises.length} esercizi · ${n}/${t} serie`;
 $('sessionBar').style.width=(t?100*n/t:0)+'%';
 $('sessionGroups').innerHTML=tags(s);
 $('finish').disabled=!n;
 $('nextInfo').innerHTML=next?`<div class="row"><div><span class="kicker">PROSSIMA SERIE</span><strong>${escape(next.e.name)} · S${next.e.sets.indexOf(next.x)+1}</strong></div>${action('jump',icon('arrow'),'round',`data-e="${escape(next.e.id)}" data-set="${escape(next.x.id)}" aria-label="Vai alla prossima serie"`)}</div>`:s.exercises.length?'<span class="muted">Tutte le serie sono state gestite.</span>':'<span class="muted">Aggiungi il primo esercizio per iniziare.</span>';
 $('exerciseList').innerHTML=s.exercises.length?s.exercises.map((e,i)=>{
 let recent=M.latest(db.history,e.name,s.id,s.date),previous=recent[0],last=previous?.exercises.flatMap(M.workSets)||[];
 let c=e.sets.filter(M.isDone).length;
 return `<section class="card exercise" id="ex-${escape(e.id)}">
 <button class="exercise-head" data-action="collapse" data-e="${escape(e.id)}"><div class="flex"><strong>${escape(e.name)}</strong><span class="muted">${escape(e.group)} · ${c}/${e.sets.length} serie</span></div><span class="chevron ${collapsed.has(e.id)?'':'rotated'}">${icon('arrow')}</span></button>
 ${collapsed.has(e.id)?'':`<div class="exercise-body">
 ${last.length?`<div class="last-info"><span class="kicker">ULTIMA SEDUTA · ${date(previous.session.date)}</span><span>${last.slice(0,6).map(x=>`${fmt(x.kg)} × ${x.reps} · RIR ${x.rir}`).join(' / ')}${last.length>6?' …':''}</span></div>`:''}
 ${s.preset==='chest-strength'&&e.note?`<p class="muted small" style="margin-bottom:10px">${escape(e.note)}</p><p class="muted tiny" style="margin-bottom:8px">Kg e ripetizioni proposti sono modificabili. Registra il RIR effettivo e conferma con ✓.</p>`:''}
 ${M.mainBench(s)?.id===e.id?action('bench-entry','Importa panca al multipower','secondary small','style="margin-bottom:10px"'):''}
 ${(e.name==='Dead Stop Bench Press al multipower'||e.name==='Dead Stop Bench Press')&&s.preset==='chest-strength'?action('smith-entry','Importa serie multipower','secondary small','style="margin-bottom:10px"')+action('dead-stop-plan','Aggiorna carichi Dead Stop','secondary small','style="margin:0 0 10px 6px"'):''}
 <div class="set-table"><div class="set-row table-head"><span>S</span><span>${(e.name==='Dead Stop Bench Press al multipower'||e.name==='Panca piana al multipower')?'Kg dischi':e.name==='Distensioni inclinate con manubri'?'Kg/man.':e.name==='Croci ai cavi'?'Kg/lato':'Kg'}</span><span>Rip.</span><span>RIR</span><span>Rec(s)</span><span>✓</span></div>
 ${e.sets.map((x,j)=>renderSet(s,e,x,j,next,recent)).join('')}</div>
 <div class="actions add-actions">${action('add-set','+ Serie','secondary small',`data-e="${escape(e.id)}"`)}${action('add-warmup','+ Avvicinamento','quiet small',`data-e="${escape(e.id)}"`)}</div>
 <details class="exercise-options"><summary>Impostazioni esercizio</summary><label>Gruppo muscolare<select data-field="group" data-e="${escape(e.id)}">${M.categories.map(g=>`<option ${g===e.group?'selected':''}>${escape(g)}</option>`).join('')}</select></label><label>Incremento disponibile (kg)<input data-field="step" data-e="${escape(e.id)}" inputmode="decimal" type="text" value="${escape(e.step)}" aria-label="Incremento di carico disponibile"></label><p class="muted tiny">Usa la stessa unità del carico registrato (totale, per manubrio o per lato).</p><label>Note tecniche<input data-field="note" data-e="${escape(e.id)}" value="${escape(e.note)}" placeholder="Aggiungi una nota"></label><div class="actions">${action('move-up','↑ Sposta','secondary small',`data-e="${escape(e.id)}" ${i===0?'disabled':''}`)}${action('move-down','↓ Sposta','secondary small',`data-e="${escape(e.id)}" ${i===s.exercises.length-1?'disabled':''}`)}${action('remove-ex','Rimuovi esercizio','danger quiet small',`data-e="${escape(e.id)}"`)}</div></details>
 </div>`}</section>`;
 }).join(''):`<div class="empty empty-workout"><div class="large-icon">${icon('workout')}</div><h3>Allenamento libero</h3><p>Aggiungi qualsiasi esercizio. Nessuna scheda obbligatoria.</p></div>`;
 $('addExercise').textContent=s.exercises.length?'+ Aggiungi esercizio':'+ Aggiungi il primo esercizio';
 tick();
}
function loadUnit(e,kg){
 const smith=M.normalize(e.name).includes('multipower')&&/panca|bench press/.test(M.normalize(e.name));
 if(smith)return fmt(kg)+' kg ('+fmt(kg/2)+'/lato)';
 if(/manubr/.test(M.normalize(e.name)))return fmt(kg)+' kg/man.';
 if(M.normalize(e.name)==='croci ai cavi')return fmt(kg)+' kg/lato';
 return fmt(kg)+' kg';
}
function recommendationMarkup(s,e,x,next,recent,sg){
 if(x.status!=='pending')return '';
 sg=sg??M.suggestion(s,e,x,db.history,recent);
 if(!sg)return x.kind==='work'?'<p class="rec-empty">Nessun carico di riferimento: inserisci un valore prudente.</p>':'';
 const attrs=`data-e="${escape(e.id)}" data-set="${escape(x.id)}"`;
 const labels={increase:'Aumenta gradualmente',reduce:'Riduci',hold:'Mantieni',plan:'Piano'};
 const source=sg.source,when=sg.historyDate?date(sg.historyDate).slice(0,5):null;
 const sourceText=source?(when?'Ultima seduta '+when:sg.origin)+': '+fmt(source.kg)+' × '+source.reps+(source.rir!==''?' · RIR '+fmt(source.rir):''):sg.origin;
 const t=sg.trend;
 const comparison=t?`${fmt(t.priorKg)} × ${t.priorReps} (RIR ${fmt(t.priorRir)}) → ${fmt(t.lastKg)} × ${t.lastReps} (RIR ${fmt(t.lastRir)})`:'';
 const isNext=next?.x.id===x.id;
 return `<div class="rec-row" data-direction="${escape(sg.direction)}">
 <div class="rec-copy"><div class="rec-title"><span>Consigliato</span> <strong>${escape(loadUnit(e,sg.kg))}</strong> <span class="rec-direction">· ${escape(labels[sg.direction]??'Valuta')}</span></div>
 <div class="rec-detail">${escape(sourceText)}${sg.origin.includes('serie disponibile')?' · riferimento alternativo':''}</div>
 ${sg.historical?`<div class="rec-detail">Ultima seduta ${date(sg.historicalDate).slice(0,5)}: ${fmt(sg.historical.kg)} × ${sg.historical.reps} · RIR ${fmt(sg.historical.rir)}</div>`:''}
 ${t?`<div class="rec-detail">${escape(t.label)} · ${escape(comparison)}</div>`:''}
 ${isNext?`<div class="rec-detail rec-reason">${escape(sg.reason)}</div>`:''}
 </div>${action('apply','Usa','suggest rec-use',attrs+' title="Inserisci solo il carico consigliato" aria-label="Applica '+escape(loadUnit(e,sg.kg))+'"')}</div>`;
}
function refreshRecommendations(s,e){
 const recent=M.latest(db.history,e.name,s.id,s.date),next=nextSet(s);
 for(const x of e.sets){
  const block=$('set-'+x.id);if(!block)continue;
  const sg=M.suggestion(s,e,x,db.history,recent),rec=block.querySelector('.recommendation');
  if(rec)rec.innerHTML=recommendationMarkup(s,e,x,next,recent,sg);
  const kg=block.querySelector('input[data-field="kg"]');
  if(kg)kg.placeholder=sg?fmt(sg.kg):x.targetKg!=null?fmt(x.targetKg):'—';
 }
}
function renderSet(s,e,x,j,next,recent){
 let suggest=M.suggestion(s,e,x,db.history,recent),isNext=next?.x.id===x.id,attrs=`data-e="${escape(e.id)}" data-set="${escape(x.id)}"`;
 const fields=[['kg',suggest?fmt(suggest.kg):x.targetKg!=null?fmt(x.targetKg):'—'],['reps',x.targetReps??'—'],['rir',x.targetRir===''?'—':x.targetRir??'—'],['rest','s']];
 return `<div class="set-block ${x.status} ${isNext?'next-set':''}" id="set-${escape(x.id)}"><div class="set-row"><button class="set-kind" data-action="set-menu" ${attrs} aria-label="Opzioni serie ${j+1}">${x.kind==='warmup'?'A'+e.sets.slice(0,j+1).filter(y=>y.kind==='warmup').length:e.sets.slice(0,j+1).filter(y=>y.kind==='work').length}</button>${fields.map(([k,ph])=>`<input type="text" inputmode="${k==='kg'||k==='rir'?'decimal':'numeric'}" autocomplete="off" ${attrs} data-field="${k}" value="${escape(x[k])}" placeholder="${escape(ph)}" aria-label="${escape(e.name)} serie ${j+1} ${k}" ${x.status==='skip'?'disabled':''}>`).join('')}${action('mark',x.status==='done'?icon('check'):x.status==='skip'?'–':'○',x.status==='done'?'set-check done':'set-check',`${attrs} aria-label="${x.status==='done'?'Riapri':'Completa'} serie ${j+1}"`)}</div>
 ${x.status==='pending'?`<div class="set-help"><span>Target: ${x.targetKg!=null?escape(loadUnit(e,x.targetKg))+' · ':''}${x.targetReps||'—'} rip.${x.targetRir!==''?' · RIR '+x.targetRir:''}</span>${x.kind==='warmup'?'<span>Avvicinamento</span>':''}</div>`:''}
 <div class="recommendation">${recommendationMarkup(s,e,x,next,recent,suggest)}</div>
 ${x.partialReps?`<p class="muted tiny set-help">${fmt(x.partialReps)} rip. parziale oltre alle ripetizioni complete</p>`:''}
 ${x.actual!=null?`<p class="muted tiny set-help">Recupero misurato: ${fmt(x.actual)} s</p>`:''}
 </div>`;
}
function openWorkout(s){
 if(!s)return;M.refreshChestDraft(s);db.activeId=s.id;collapsed=new Set(s.exercises.filter(e=>e.sets.every(x=>x.status!=='pending')).map(e=>e.id));save();renderSession();renderViews();
 if(!$('workoutDialog').open)$('workoutDialog').showModal();
}
function newWorkout(from){
 let s=from?M.repeat(from):M.newSession();db.drafts.push(s);openWorkout(s);
}
function openChestPreset(forceNew=false){let s=forceNew?null:(active()?.preset==='chest-strength'?active():db.drafts.filter(x=>x.preset==='chest-strength').at(-1));if(!s){s=M.chestPreset();db.drafts.push(s);}openWorkout(s);return s;}
function recordBenchEntry(s){
 const raw=prompt('Incolla il codice delle due serie di avvicinamento, delle due allenanti e del carico successivo.','');
 if(raw==null||!raw.trim())return;
 try{
  const data=M.parseBenchEntry(raw),today=M.localDate();
  let selected=s&&s.date===today?s:db.drafts.find(x=>x.date===today&&M.mainBench(x))??db.drafts.find(x=>x.date===today&&x.preset==='chest-strength');
  const isNew=!selected;if(isNew)selected=M.chestPreset();
  const conflicts=M.benchConflicts(selected,data),existing=M.mainBench(selected);
  const rows=[...data.warmups.map((v,i)=>'A'+(i+1)+': '+fmt(v.kg/2)+' kg/lato × '+v.reps),...data.entries.map((v,i)=>'S'+(i+1)+': '+fmt(v.kg/2)+' kg/lato × '+v.reps+' · RIR '+fmt(v.rir))].join('\n');
  const message='Panca piana al multipower · '+date(selected.date)+(isNew?' (nuova sessione)':'')+'\n'+rows+'\nProssime serie: '+fmt(data.nextKg/2)+' kg/lato. Confermi?'+(conflicts.length?' Corregge '+conflicts.join(', ')+'.':'')+(existing&&existing.name!=='Panca piana al multipower'?' Conferma che le serie di questa panca sono al multipower.':'');
  if(!confirm(message))return;
  const result=M.applyBenchEntry(selected,data,conflicts.length>0);
  if(isNew)db.drafts.push(selected);
  const ok=save();openWorkout(selected);collapsed.delete(result.exercise.id);renderSession();notice(ok?'4 serie importate. Recupero misurato non inventato; avvia il timer se necessario.':'Salvataggio locale non disponibile. Esporta un backup.');
 }catch(err){notice(err.message||'Impossibile importare la panca.');}
}
function recordSmithEntry(s){
 if(!s||!M.smithExercise(s)){notice('Apri la scheda petto con il Dead Stop Bench Press.');return;}
 const raw=prompt('Incolla il codice delle serie: kg totali; ripetizioni; RIR per ogni serie; kg prossime serie.','');
 if(raw==null||!raw.trim())return;
 try{
  const data=M.parseSmithEntry(raw),e=M.smithExercise(s),conflicts=M.smithConflicts(s,data);
  const rows=data.entries.map((v,i)=>'S'+(i+1)+': '+fmt(v.kg)+' kg totali ('+fmt(v.kg/2)+' per lato) × '+v.reps+' · RIR '+fmt(v.rir)).join('\n');
  const message='Sessione '+date(s.date)+' · multipower.\n'+rows+'\nProssime serie: '+fmt(data.nextKg)+' kg totali. Confermi?'+(conflicts.length?' Le serie già registrate '+conflicts.join(', ')+' verranno corrette.':'')+' Il recupero misurato non viene inventato.';
  if(!confirm(message))return;
  M.applySmithEntry(s,data,conflicts.length>0);
  const ok=save();collapsed.delete(e.id);renderSession();renderViews();notice(ok?data.entries.length+' serie registrate. Recupero non misurato lasciato vuoto; avvia il timer manualmente se necessario.':'Salvataggio locale non disponibile. Esporta un backup.');
 }catch(err){notice(err.message||'Impossibile registrare le serie.');}
}
function finishWorkout(){
 const s=active();if(!s||!count(s))return;
 let n=count(s),t=total(s);
 if(n<t&&!confirm(`Hai completato ${n}/${t} serie. Concludere e segnare le altre come non eseguite?`))return;
 warnNativeTimer(s.timer);
 let h=M.finalize(s),i=db.history.findIndex(x=>x.id===h.id);
 if(i>=0)db.history[i]=h;else db.history.push(h);
 db.drafts=db.drafts.filter(x=>x.id!==s.id);db.activeId=db.drafts.at(-1)?.id??null;notified=null;let ok=save();
 $('workoutDialog').close();setTab('history');openHistory(h.id);
 notice(ok?'Allenamento salvato nello storico.':'Allenamento registrato in memoria: esporta un backup.');
}
function openHistory(id){
 let s=db.history.find(x=>x.id===id);if(!s)return;selectedHistory=id;
 $('detailTitle').textContent=M.titleFor(s);$('detailBody').innerHTML=`<div class="row"><span class="kicker">${date(s.date)}</span><span class="muted">${M.workingCount(s)} serie allenanti</span></div>${tags(s)}
 ${s.exercises.map(e=>`<div class="card"><h3>${escape(e.name)}</h3><p class="muted">${escape(e.group)}</p>${e.sets.map((x,j)=>`<div class="logged-set"><span>${x.kind==='warmup'?'A':'S'}${j+1}</span><strong>${M.isDone(x)?`${fmt(x.kg)} kg × ${x.reps}${x.partialReps?' + '+fmt(x.partialReps)+' parz.':''}`:'Non eseguita'}</strong><span>${M.isDone(x)?`RIR ${x.rir===''?'—':x.rir}`:''}</span><span>${M.isDone(x)?`${x.actual!=null?x.actual:x.rest}s`+(x.actual!=null?' mis.':' prev.') :''}</span></div>`).join('')}${e.note?`<p class="muted">${escape(e.note)}</p>`:''}</div>`).join('')}
 ${s.note?`<p class="card">${escape(s.note)}</p>`:''}
 <div class="actions">${action('repeat','Ripeti scheda','primary',`data-id="${escape(id)}"`)}${action('edit-history','Modifica','secondary',`data-id="${escape(id)}"`)}</div>${action('session-patch','Importa aggiornamento sessione','secondary wide','style="margin:8px 0"')}
 <div class="actions">${action('copy-report','Copia per ChatGPT','secondary',`data-id="${escape(id)}"`)}${action('share-report','Condividi','secondary',`data-id="${escape(id)}"`)}</div><textarea id="detailReport" readonly hidden aria-label="Riepilogo"></textarea><p class="muted small">Le sessioni sono locali. Incolla il riepilogo in ChatGPT per renderlo disponibile nella chat.</p>${action('delete-history','Elimina sessione','danger quiet small',`data-id="${escape(id)}"`)}`;
 if(!$('detailDialog').open)$('detailDialog').showModal();
}
function libraryList(){
 let map=new Map();M.library.forEach(x=>map.set(M.normalize(x.name),x));db.custom.forEach(x=>map.set(M.normalize(x.name),{...map.get(M.normalize(x.name)),...x}));
 return [...map.values()];
}
function recentNames(){
 let seen=new Set(),out=[];
 for(let s of [...db.drafts.slice().reverse(),...sortedHistory()])for(let e of s.exercises){let k=M.normalize(e.name);if(!seen.has(k)){seen.add(k);out.push({name:e.name,group:e.group});}}
 return out;
}
function showPicker(){
 $('searchExercise').value='';pickerTab=recentNames().length?'recent':'all';renderPicker();$('pickerDialog').showModal();
}
function renderPicker(){
 let q=$('searchExercise').value.trim(),n=M.normalize(q),lib=libraryList(),recent=recentNames();
 let src=q?Array.from(new Map([...lib,...recent].map(x=>[M.normalize(x.name),x])).values()).filter(x=>M.normalize(x.name).includes(n)||M.normalize(x.group).includes(n)):pickerTab==='recent'?recent.length?recent:lib.slice(0,12):lib;
 $('pickerTabs').innerHTML=action('picker-recent','Recenti',pickerTab==='recent'?'selected':'')+action('picker-all','Catalogo',pickerTab==='all'?'selected':'');
 $('pickerResults').innerHTML=src.length?src.map(x=>`<button class="pick-row" data-action="pick" data-name="${escape(x.name)}"><div><strong>${escape(x.name)}</strong><span class="muted">${escape(M.classify(x.name,db.custom))}</span></div>${icon('plus')}</button>`).join(''):'<div class="empty">Nessun risultato. Puoi creare un nuovo esercizio.</div>';
 let exists=lib.some(x=>M.normalize(x.name)===n)||recent.some(x=>M.normalize(x.name)===n);
 $('customAdd').innerHTML=q&&!exists?`<div class="card"><div class="kicker">NUOVO ESERCIZIO</div><h3>${escape(q)}</h3><p class="muted">Gruppo rilevato: ${escape(M.classify(q,db.custom))}. Potrai correggerlo.</p>${action('custom-pick','Aggiungi esercizio','primary wide')}</div>`:'';
}
function addExercise(name){
 let s=active();name=String(name||'').trim().slice(0,120);if(!s||!name)return;
 let e=M.newExercise(name,db.custom);
 if(s.exercises.some(x=>M.normalize(x.name)===M.normalize(e.name))&&!confirm('Esercizio già presente. Aggiungerlo di nuovo?'))return;
 if(!libraryList().some(x=>M.normalize(x.name)===M.normalize(name)))db.custom.push({name:e.name,group:e.group});
 s.exercises.push(e);collapsed.delete(e.id);$('pickerDialog').close();save();renderSession();
 setTimeout(()=>$('ex-'+e.id)?.scrollIntoView({block:'start',behavior:'smooth'}),30);
}
function editSetMenu(e,x){
 $('setMenu').innerHTML=`<h3>Serie ${e.sets.indexOf(x)+1} · ${escape(e.name)}</h3><p class="muted">Tipo di serie e obiettivi suggeriti</p><label>Tipo<select id="setKind"><option value="work" ${x.kind==='work'?'selected':''}>Allenante</option><option value="warmup" ${x.kind==='warmup'?'selected':''}>Avvicinamento</option></select></label><div class="stat-grid two"><label>Rep target<input id="targetReps" type="number" min="1" value="${escape(x.targetReps)}"></label><label>RIR target<input id="targetRir" type="number" min="0" step="0.5" value="${escape(x.targetRir)}"></label></div><div class="actions">${action('save-set-options','Salva','primary',`data-e="${escape(e.id)}" data-set="${escape(x.id)}"`)}${action('skip-set',x.status==='skip'?'Ripristina':'Salta serie','secondary',`data-e="${escape(e.id)}" data-set="${escape(x.id)}"`)}${action('remove-set','Rimuovi','danger quiet',`data-e="${escape(e.id)}" data-set="${escape(x.id)}"`)}</div>`;
 $('setDialog').showModal();
}
const fmtTime=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
function prepareSound(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){sound=sound||new AC();sound.resume().catch(()=>{});}}catch(e){}}
function beep(){try{if(!sound||sound.state!=='running')return;let o=sound.createOscillator(),g=sound.createGain();o.frequency.value=740;g.gain.value=.08;o.connect(g);g.connect(sound.destination);o.start();o.stop(sound.currentTime+.18);}catch(e){}}
const IOS_SHORTCUT='Strength Timer';
function nativeTimerURL(seconds){
 return 'shortcuts://run-shortcut?name='+encodeURIComponent(IOS_SHORTCUT)+'&input=text&text='+encodeURIComponent(String(Math.max(1,Math.ceil(seconds))));
}
function nativeRemaining(timer,now=Date.now()){return timer?Math.max(0,Math.ceil((timer.end-now)/1000)):0;}
function launchNativeTimer(s,test=false){
 let t=s?.timer,seconds=test?10:nativeRemaining(t);
 if(!seconds){notice('Avvia prima il recupero.');return;}
 if(!test){
  // Clock timers are independent. Never create duplicates silently.
  if(t.iosRequestedUntil>Date.now()&&!confirm('Potrebbe esserci già un timer in Orologio. Annullalo prima di avviarne un altro. Continuare?'))return;
  const previous=t.iosRequestedUntil;
  t.iosRequestedUntil=Date.now()+seconds*1000;
  if(!save()){if(previous===undefined)delete t.iosRequestedUntil;else t.iosRequestedUntil=previous;notice('Impossibile salvare il recupero. Esporta un backup prima di uscire.');return;}
  tick();
 }
 // Keep the handoff within the user's direct tap; no async network call.
 try{location.href=nativeTimerURL(seconds);}catch(err){notice('Apri Comandi Rapidi e verifica che Strength Timer sia configurato.');}
}
function warnNativeTimer(t){
 if(t?.iosRequestedUntil>Date.now())notice('Il timer Orologio è indipendente: annullalo o regolalo anche lì.');
}
function startTimer(s,x=null,seconds=120,label='Recupero'){
 warnNativeTimer(s.timer);
 prepareSound();let now=Date.now();s.timer={start:now,end:now+Math.max(1,Math.floor(Number(seconds)||120))*1000,setId:x?.id??null,label};notified=null;save();tick();
}
function stopTimer(s,measure=true){
 if(!s?.timer)return;let t=s.timer;warnNativeTimer(t);
 if(measure&&t.setId){let x=s.exercises.flatMap(e=>e.sets).find(x=>x.id===t.setId);if(x)x.actual=Math.max(0,Math.round((Date.now()-t.start)/1000));}
 s.timer=null;notified=null;save();tick();
}
function tick(){
 let s=active(),t=s?.timer,seconds=t?Math.ceil((t.end-Date.now())/1000):0;
 let value=t?(seconds<0?'+':'')+fmtTime(Math.abs(seconds)):'—:—';
 $('timerClock').textContent=value;$('globalClock').textContent=value;
 $('timerLabel').textContent=t?seconds<=0?'Recupero previsto completato':t.label:'Timer pronto';
 $('globalTimer').hidden=!t;$('timerCard').classList.toggle('expired',!!t&&seconds<=0);
 const left=nativeRemaining(t);for(const id of ['iosTimerButton','globalIosTimerButton']){$(id).disabled=left===0;$(id).textContent=t?.iosRequestedUntil>Date.now()?'Timer iPhone ↗':'Timer iPhone';}
 $('iosTimerHint').textContent=t?.iosRequestedUntil>Date.now()?'Richiesta inviata a Comandi Rapidi. Stop e +30s non modificano Orologio.':'Conto alla rovescia fuori app tramite Orologio. Configura una volta in Home.';
 if(t&&seconds<=0&&notified!==t.end){notified=t.end;if(!document.hidden&&Date.now()-t.end<1500){beep();try{navigator.vibrate?.(120);}catch(e){}}}
}
function refreshStatus(){
 let s=active();if(!s)return;let t=total(s),n=count(s);$('sessionMeta').textContent=`${s.exercises.length} esercizi · ${n}/${t} serie`;$('sessionBar').style.width=(t?100*n/t:0)+'%';$('finish').disabled=!n;$('workoutName').textContent=M.titleFor(s);$('sessionGroups').innerHTML=tags(s);
}
function readNumber(raw,integer=false){let v=String(raw).trim().replace(',','.');if(v==='')return '';if(!/^\d+(?:\.\d+)?$/.test(v))return null;let n=Number(v);return Number.isFinite(n)&&n>=0&&(!integer||Number.isInteger(n))?n:null;}
function fields(ev){
 const t=ev.target,f=t.dataset.field,s=active();if(!f||!s)return;
 let e=s.exercises.find(x=>x.id===t.dataset.e),x=e?.sets.find(x=>x.id===t.dataset.set);
 if(!e)return;
 if(f==='group'||f==='step'){
  if(f==='group'){if(!M.categories.includes(t.value))return;e.group=t.value;}
  else{const step=readNumber(t.value);if(typeof step!=='number'||step<=0||step>100){t.value=e.step;notice('Inserisci un incremento positivo e realistico.');return;}e.step=step;}
  const i=db.custom.findIndex(v=>M.normalize(v.name)===M.normalize(e.name));const c={name:e.name,group:e.group,step:e.step};
  if(i<0)db.custom.push(c);else db.custom[i]={...db.custom[i],...c};
  save();renderSession();return;
 }
 if(f==='note'){e.note=t.value.slice(0,500);save();return;}
 if(!x||!['kg','reps','rir','rest'].includes(f))return;
 const wasDone=x.status==='done';let v=readNumber(t.value,f==='reps'||f==='rest');if(v===null){t.setAttribute('aria-invalid','true');x[f]='';}else{t.removeAttribute('aria-invalid');x[f]=v;}
 if(x.status==='done'&&!M.isDone(x)){x.status='pending';if(s.timer?.setId===x.id)stopTimer(s,false);let block=t.closest('.set-block');block?.classList.remove('done');let check=block?.querySelector('.set-check');if(check){check.classList.remove('done');check.textContent='○';}}
 save();refreshStatus();if(wasDone)refreshRecommendations(s,e);
}
function mark(e,x){
 let s=active();if(x.status!=='pending'){if(s.timer?.setId===x.id)stopTimer(s,false);x.status='pending';x.actual=null;}
 else{
  let test={...x,status:'done'};if(!M.isDone(test)){notice(x.kind==='warmup'?'Conferma kg e ripetizioni effettivi. RIR facoltativo per l’avvicinamento.':'Inserisci kg, ripetizioni e RIR effettivi.');let first=document.querySelector(`#set-${CSS.escape(x.id)} input[aria-invalid="true"],#set-${CSS.escape(x.id)} input`);first?.focus();return;}
  if(x.rest==='')x.rest=120;x.status='done';x.actual=null;if(x.rest>0)startTimer(s,x,x.rest,e.name+' · S'+(e.sets.indexOf(x)+1));else stopTimer(s,false);
 }
 save();renderSession();renderViews();
}
function downloadBackup(){
 const data=JSON.stringify(db,null,2);let url=URL.createObjectURL(new Blob([data],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download='strength-backup-'+M.localDate()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
// Text and file import share the same validated, local-only merge.
let pendingPatch=null,patchTarget=null;
function resetPatchChoice(){
 pendingPatch=null;patchTarget=null;$('patchChoices').replaceChildren();$('patchChoices').hidden=true;$('patchApply').textContent='Cerca sessione';
}
function showPatchImport(){
 $('patchText').value='';$('patchStatus').textContent='';resetPatchChoice();
 if(!$('patchDialog').open)$('patchDialog').showModal();
}
function renderPatchChoices(patch){
 pendingPatch=patch;const candidates=M.patchCandidates(db,patch);
 const exact=candidates.filter(x=>x.exact&&x.related),same=candidates.filter(x=>x.exact);
 patchTarget=exact.length===1?exact[0]:exact.length===0&&same.length===1?same[0]:null;
 const choices=$('patchChoices');choices.replaceChildren();choices.hidden=false;
 let label=document.createElement('p');label.className='muted small';
 label.textContent=candidates.length?'Seleziona l’allenamento del '+date(patch.date)+'. Puoi scegliere anche dallo storico.':'Non ho trovato una sessione compatibile in questo archivio. Apri Strength dalla Home dell’iPhone oppure recupera soltanto i dati presenti nel file.';
 choices.append(label);
 for(const candidate of candidates){
  const s=candidate.session,b=document.createElement('button');b.type='button';b.className='secondary wide patch-choice';b.dataset.action='patch-select';b.dataset.id=s.id;b.dataset.source=candidate.source;
  b.setAttribute('aria-pressed',String(patchTarget?.session.id===s.id&&patchTarget?.source===candidate.source));
  const title=document.createElement('strong');title.textContent=M.titleFor(s);
  const meta=document.createElement('span');meta.className='muted small';
  meta.textContent=date(s.date)+' · '+(candidate.source==='history'?'Storico':'In corso')+' · '+count(s)+'/'+total(s)+' serie'+(!candidate.exact?' · Data diversa':'');
  b.append(title,meta);choices.append(b);
 }
 if(!same.length){
  const recover=document.createElement('button');recover.type='button';recover.className='secondary wide patch-choice';recover.dataset.action='patch-recover';
  recover.textContent='Ripristina dal file (solo dati disponibili)';choices.append(recover);
 }
 $('patchApply').textContent='Applica alla sessione selezionata';$('patchStatus').textContent=patchTarget?'':candidates.length?'Seleziona la sessione corretta per continuare.':'Nessuna sessione del '+date(patch.date)+' trovata in questo archivio.';
}
function readPatch(raw){
 if(typeof raw!=='string'||!raw.trim())throw Error('Incolla il codice oppure scegli il file JSON.');
 try{return M.parseSessionPatch(raw.trim().replace(/^\uFEFF/,''));}catch(err){throw Error('Codice non valido: '+(err.message||'verifica di aver copiato tutto.'));}
}
function importSessionPatch(raw){
 try{
  if(blocked)throw Error('Archivio locale non leggibile. Nessun dato verrà sovrascritto.');
  const patch=readPatch(raw);
  if(!$('patchDialog').open)$('patchDialog').showModal();
  $('patchText').value=raw;renderPatchChoices(patch);
 }catch(err){
  if(!$('patchDialog').open)$('patchDialog').showModal();
  $('patchStatus').textContent=err.message||'Importazione non riuscita.';
 }
}
function persistPatchTarget(target,merged){
 const old={drafts:db.drafts,history:db.history,activeId:db.activeId};
 if(target.source==='history')db.history=db.history.map(h=>h.id===target.session.id?merged:h);
 else{db.drafts=db.drafts.map(s=>s.id===target.session.id?merged:s);db.activeId=merged.id;}
 if(!M.validDb(db)||!save()){
  db.drafts=old.drafts;db.history=old.history;db.activeId=old.activeId;
  throw Error('Salvataggio non disponibile. Dati precedenti conservati.');
 }
 $('patchDialog').close();
 if(target.source==='history'){
  if($('workoutDialog').open)$('workoutDialog').close();
  setTab('history');openHistory(merged.id);
 }else{
  if($('detailDialog').open)$('detailDialog').close();
  openWorkout(merged);
 }
 notice('Sessione aggiornata senza duplicati. '+M.doneCount(merged)+' serie effettive.');
}
function applySelectedPatch(){
 try{
  const raw=$('patchText').value;
  if(!pendingPatch){importSessionPatch(raw);return;}
  const patch=readPatch(raw);
  if(JSON.stringify(patch)!==JSON.stringify(pendingPatch)){renderPatchChoices(patch);return;}
  if(!patchTarget)throw Error('Seleziona una sessione prima di applicare.');
  const target=M.patchCandidates(db,patch).find(x=>x.source===patchTarget.source&&x.session.id===patchTarget.session.id);
  if(!target)throw Error('La sessione selezionata non è più disponibile. Cerca nuovamente.');
  const correctDate=target.session.date!==patch.date;
  if(correctDate&&!confirm('Questa sessione è del '+date(target.session.date)+'. È davvero l’allenamento del '+date(patch.date)+'? Confermando correggerai anche la sua data. Non selezionare un allenamento diverso.'))return;
  const result=M.mergePatchTarget(target,patch,false,correctDate);
  const msg='Aggiornare '+M.titleFor(target.session)+' del '+date(patch.date)+' ('+(target.source==='history'?'storico':'sessione in corso')+')? '+result.changes.length+' serie indicate. Le altre serie restano intatte.'+(result.conflicts.length?' Corregge valori già registrati in: '+result.conflicts.join(', ')+'.':'');
  if(!confirm(msg)){$('patchStatus').textContent='Importazione annullata; nessun dato modificato.';return;}
  const merged=result.session??M.mergePatchTarget(target,patch,true,correctDate).session;
  persistPatchTarget(target,merged);
 }catch(err){$('patchStatus').textContent=err.message||'Aggiornamento non riuscito.';}
}
function recoverPatch(){
 try{
  if(blocked)throw Error('Archivio non leggibile. Nessun dato verrà sovrascritto.');
  const patch=readPatch($('patchText').value);
  if([...db.drafts,...db.history].some(s=>s.date===patch.date))throw Error('Esiste già una sessione in quella data. Selezionala anziché crearne una nuova.');
  if(!confirm('Usa questa opzione soltanto se l’allenamento originale non è presente. Verrà creata una bozza del '+date(patch.date)+' con le sole serie contenute nel file; le serie non presenti non potranno essere recuperate. Continuare?'))return;
  let base=M.newSession();base.date=patch.date;base.note='Ripristino parziale da file: dati non presenti nel file non recuperati.';
  const restored=M.applySessionPatch(base,patch,true).session;
  const oldDrafts=db.drafts,oldActive=db.activeId;db.drafts=[...db.drafts,restored];db.activeId=restored.id;
  if(!M.validDb(db)||!save()){db.drafts=oldDrafts;db.activeId=oldActive;throw Error('Impossibile salvare il ripristino.');}
  $('patchDialog').close();if($('detailDialog').open)$('detailDialog').close();openWorkout(restored);notice('Ripristino parziale: '+M.doneCount(restored)+' serie dal file.');
 }catch(err){$('patchStatus').textContent=err.message||'Ripristino non riuscito.';}
}
async function loadPatchFile(file){
 if(!file)return;
 try{const raw=await file.text();$('patchText').value=raw;importSessionPatch(raw);}
 catch(err){$('patchStatus').textContent='Impossibile leggere il file. Selezionalo di nuovo.';}
}
async function importBackup(file){
 if(!file)return;
 try{
  const raw=await file.text();const parsed=JSON.parse(raw);if(parsed?.type==='strength-update'){importSessionPatch(raw);return;}let incoming=M.migrate(parsed),n=0,skips=0;
  if(!M.validDb(incoming))throw Error('bad backup');
  for(let h of incoming.history){if(db.history.some(x=>x.id===h.id)){skips++;continue;}db.history.push(M.clone(h));n++;}
  for(let d of incoming.drafts){if(db.drafts.some(x=>x.id===d.id)||db.history.some(x=>x.id===d.id)){skips++;continue;}db.drafts.push(M.clone(d));n++;}
  for(let c of incoming.custom){if(!db.custom.some(x=>M.normalize(x.name)===M.normalize(c.name)))db.custom.push(c);}
  if(!active()&&db.drafts.length)db.activeId=db.drafts.at(-1).id;
  save();renderViews();notice(`${n} sessioni importate${skips?' · '+skips+' già presenti':''}.`);
 }catch(e){notice('Backup non valido. Nessun dato importato.');}
}
async function shareReport(id,share=false){
 let s=db.history.find(x=>x.id===id)||active();if(!s)return;
 let text=M.report(s);
 if(share&&navigator.share){try{await navigator.share({title:M.titleFor(s),text});return;}catch(e){if(e.name==='AbortError')return;}}
 try{await navigator.clipboard.writeText(text);notice('Copiato. Incollalo nella chat di ChatGPT.');}
 catch(e){let out=$('detailDialog').open?$('detailReport'):$('sessionReport');if(out){out.hidden=false;out.value=text;out.focus();out.select();notice('Seleziona e copia il riepilogo.');}}
}
$('nav').innerHTML=[['home','Home','home'],['workout','Allenamento','workout'],['history','Storico','history'],['progress','Progressi','progress']].map(([t,l,i])=>`<button data-tab="${t}" aria-current="${t==='home'?'page':'false'}">${icon(i)}<span>${l}</span></button>`).join('');
$('nav').addEventListener('click',ev=>{let b=ev.target.closest('[data-tab]');if(!b)return;if(b.dataset.tab==='workout'){active()?openWorkout(active()):newWorkout();}else setTab(b.dataset.tab);});
document.addEventListener('click',ev=>{
 let b=ev.target.closest('[data-action]');if(!b||b.disabled)return;let a=b.dataset.action,s=active(),e=s?.exercises.find(x=>x.id===b.dataset.e),x=e?.sets.find(x=>x.id===b.dataset.set),id=b.dataset.id;
 if(a==='new'){newWorkout();return;}
 if(a==='session-patch'){showPatchImport();return;}
 if(a==='patch-apply'){applySelectedPatch();return;}
 if(a==='patch-select'){if(pendingPatch){patchTarget=M.patchCandidates(db,pendingPatch).find(x=>x.session.id===id&&x.source===b.dataset.source)||null;$('patchChoices').querySelectorAll('[data-action="patch-select"]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));$('patchStatus').textContent=patchTarget&&!patchTarget.exact?'Data diversa: conferma solo se è lo stesso allenamento.':'';}return;}
 if(a==='patch-recover'){recoverPatch();return;}
 if(a==='patch-file'){$('patchFile').click();return;}
 if(a==='patch-close'){$('patchDialog').close();return;}
 if(a==='chest-preset'){openChestPreset();return;}
 if(a==='bench-entry-home'){recordBenchEntry(s);return;}
 if(a==='bench-entry'){recordBenchEntry(s);return;}
 if(a==='smith-entry-home'){recordSmithEntry(openChestPreset());return;}
 if(a==='smith-entry'){recordSmithEntry(s);return;}
 if(a==='dead-stop-plan'){if(s&&M.refreshDeadStopPlan(s)){save();renderSession();renderViews();notice('Carichi Dead Stop aggiornati. Serie registrate e timer conservati.');}else notice('Carichi già aggiornati o modificati manualmente.');return;}
 if(a==='chest-new'){if(confirm('Aprire una nuova scheda con i carichi aggiornati? La sessione precedente resta salvata tra le bozze.'))openChestPreset(true);return;}
 if(a==='refresh-app'){refreshApp();return;}
 if(a==='open-shortcuts'){location.href='shortcuts://';return;}
 if(a==='test-native-timer'){launchNativeTimer(null,true);return;}
 if(a==='native-timer'){launchNativeTimer(s);return;}
 if(a==='ios-timer-help'){if($('workoutDialog').open)$('workoutDialog').close();setTab('home');let d=$('iosTimerSetup');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'center'});}return;}
 if(a==='resume'){openWorkout(db.drafts.find(x=>x.id===id));return;}
 if(a==='discard'){if(confirm('Eliminare questa sessione in corso?')){db.drafts=db.drafts.filter(x=>x.id!==id);if(db.activeId===id)db.activeId=db.drafts.at(-1)?.id??null;save();renderViews();}return;}
 if(a==='go-history'){setTab('history');return;}
 if(a==='history-detail'){openHistory(id);return;}
 if(a==='repeat'){let h=db.history.find(x=>x.id===id);if(h){if($('detailDialog').open)$('detailDialog').close();newWorkout(h);}return;}
 if(a==='edit-history'){let h=db.history.find(x=>x.id===id);if(h){let draft=db.drafts.find(x=>x.id===id);if(!draft){draft=M.clone(h);draft.finishedAt=null;draft.timer=null;db.drafts.push(draft);}$('detailDialog').close();openWorkout(draft);}return;}
 if(a==='delete-history'){if(confirm('Eliminare definitivamente questa sessione dallo storico?')){db.history=db.history.filter(x=>x.id!==id);save();$('detailDialog').close();renderViews();}return;}
 if(a==='copy-report'||a==='share-report'){shareReport(id,a==='share-report');return;}
 if(a==='export'){downloadBackup();return;}
 if(a==='import'){$('backupFile').click();return;}
 if(a==='period'){period=+b.dataset.period;renderProgress();return;}
 if(a==='metric'){metric=b.dataset.metric;renderProgress();return;}
 if(a==='group-progress'){filterProgress=b.dataset.group;progressExercise='';renderProgress();return;}
 if(a==='exercise-progress'){progressExercise=b.dataset.key;renderProgress();$('exerciseFilter')?.scrollIntoView({behavior:'smooth',block:'center'});return;}
 if(a==='close-workout'){$('workoutDialog').close();return;}
 if(a==='close-detail'){$('detailDialog').close();return;}
 if(a==='close-picker'){$('pickerDialog').close();return;}
 if(a==='close-set'){$('setDialog').close();return;}
 if(a==='open-timer-session'){openWorkout(active());return;}
 if(a==='add-exercise'){showPicker();return;}
 if(a==='picker-recent'||a==='picker-all'){pickerTab=a==='picker-recent'?'recent':'all';renderPicker();return;}
 if(a==='pick'||a==='custom-pick'){addExercise(a==='pick'?b.dataset.name:$('searchExercise').value);return;}
 if(!s)return;
 if(a==='finish'){finishWorkout();return;}
 if(a==='start-timer'){let n=nextSet(s);startTimer(s,null,n?.x.rest||120,'Recupero manuale');return;}
 if(a==='stop-timer'){stopTimer(s,true);if($('workoutDialog').open)renderSession();return;}
 if(a==='plus-timer'){if(s.timer){warnNativeTimer(s.timer);s.timer.end+=30000;notified=null;save();tick();}else startTimer(s,null,150,'Recupero manuale');return;}
 if(!e)return;
 if(a==='collapse'){collapsed.has(e.id)?collapsed.delete(e.id):collapsed.add(e.id);renderSession();return;}
 if(a==='jump'){collapsed.delete(e.id);renderSession();setTimeout(()=>$('set-'+b.dataset.set)?.scrollIntoView({behavior:'smooth',block:'center'}),20);return;}
 if(a==='add-set'||a==='add-warmup'){let prev=e.sets.at(-1),v=M.emptySet({reps:prev?.targetReps||8,rir:[prev?.targetRir??2],rest:prev?.rest||120},0,a==='add-warmup'?'warmup':'work');if(a==='add-warmup'){let i=e.sets.findIndex(y=>y.kind==='work'&&y.status==='pending');if(i<0)e.sets.push(v);else e.sets.splice(i,0,v);}else e.sets.push(v);save();renderSession();setTimeout(()=>$('set-'+v.id)?.scrollIntoView({behavior:'smooth',block:'center'}),20);return;}
 if(a==='remove-ex'){if(e.sets.some(M.isDone)&&!confirm('Rimuovere anche le serie già registrate di questo esercizio?'))return;if(e.sets.some(y=>s.timer?.setId===y.id))stopTimer(s,false);s.exercises=s.exercises.filter(y=>y!==e);save();renderSession();return;}
 if(a==='move-up'||a==='move-down'){let i=s.exercises.indexOf(e),j=i+(a==='move-up'?-1:1);if(j>=0&&j<s.exercises.length){[s.exercises[i],s.exercises[j]]=[s.exercises[j],s.exercises[i]];save();renderSession();}return;}
 if(!x)return;
 if(a==='mark'){mark(e,x);return;}
 if(a==='apply'){let sg=M.suggestion(s,e,x,db.history);if(sg&&x.status==='pending'){x.kg=sg.kg;save();renderSession();notice('Carico consigliato inserito. Conferma la serie solo dopo averla eseguita.');}return;}
 if(a==='set-menu'){editSetMenu(e,x);return;}
 if(a==='save-set-options'){let rep=readNumber($('targetReps').value,true),rir=readNumber($('targetRir').value);if(rep===null||rep===''||rep<1||rir===null||(rir===''&&$('setKind').value!=='warmup')){notice('Controlla i valori target.');return;}x.kind=$('setKind').value;x.targetReps=rep;x.targetRir=rir;$('setDialog').close();save();renderSession();return;}
 if(a==='skip-set'){if(x.status==='done'&&!confirm('Segnare la serie già completata come non eseguita?'))return;if(s.timer?.setId===x.id)stopTimer(s,false);x.status=x.status==='skip'?'pending':'skip';x.actual=null;$('setDialog').close();save();renderSession();return;}
 if(a==='remove-set'){if(x.status==='done'&&!confirm('Eliminare la serie già registrata?'))return;if(s.timer?.setId===x.id)stopTimer(s,false);e.sets=e.sets.filter(y=>y!==x);$('setDialog').close();save();renderSession();}
});
$('exerciseList').addEventListener('input',ev=>{if(!['group','step'].includes(ev.target.dataset.field))fields(ev);});
$('exerciseList').addEventListener('change',ev=>{if(['group','step'].includes(ev.target.dataset.field))fields(ev);});
$('sessionTitle').addEventListener('input',()=>{let s=active();if(s){s.title=$('sessionTitle').value.slice(0,100);save();refreshStatus();}});
$('sessionNote').addEventListener('input',()=>{let s=active();if(s){s.note=$('sessionNote').value.slice(0,1000);save();}});
$('sessionDate').addEventListener('change',()=>{let s=active(),v=$('sessionDate').value;if(s&&/^\d{4}-\d{2}-\d{2}$/.test(v)){s.date=v;save();renderSession();}});
$('searchExercise').addEventListener('input',renderPicker);
$('backupFile').addEventListener('change',async()=>{await importBackup($('backupFile').files[0]);$('backupFile').value='';});
$('patchFile').addEventListener('change',async()=>{await loadPatchFile($('patchFile').files[0]);$('patchFile').value='';});
$('patchText').addEventListener('input',()=>{resetPatchChoice();$('patchStatus').textContent='';});
document.addEventListener('change',ev=>{let t=ev.target;if(t.id==='historyFilter'){filterHistory=t.value;renderHistory();}if(t.id==='progressFilter'){filterProgress=t.value;progressExercise='';renderProgress();}if(t.id==='exerciseFilter'){progressExercise=t.value;renderProgress();}});
$('workoutDialog').addEventListener('close',()=>{save();renderViews();});
let lastVersionCheck=0;
function refreshApp(){
 if(!save()){notice('Esporta un backup prima di ricaricare: il salvataggio locale non è disponibile.');return;}
 const url=new URL('./',location.href);url.searchParams.set('update',Date.now().toString());
 if('serviceWorker' in navigator){navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{});}
 location.replace(url.href);
}
async function checkVersion(){
 if(document.hidden||Date.now()-lastVersionCheck<30000||!navigator.onLine)return;
 lastVersionCheck=Date.now();
 try{
  const url=new URL('./index.html',location.href);url.searchParams.set('version-check',Date.now().toString());
  const r=await fetch(url.href,{cache:'no-store'});if(!r.ok)return;
  const html=await r.text();const m=html.match(/<span class="version">([0-9.]+)<\/span>/);
  if(m&&m[1]!==APP_VERSION){
    $('appUpdate').hidden=false;$('appUpdateMessage').textContent='È disponibile la versione '+m[1]+'. Aggiorna senza perdere lo storico.';
  }
 }catch(e){/* Offline: continue using the installed version. */}
}
document.addEventListener('visibilitychange',()=>{tick();if(!document.hidden)checkVersion();});
window.addEventListener('pageshow',checkVersion);window.addEventListener('online',checkVersion);
save();setTab('home');setInterval(tick,250);
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
checkVersion();
})();
