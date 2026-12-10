/* Strength Tracker data model: local-only; no external dependencies. */
const StrengthModel=(function modelFactory(){
'use strict';
const categories=['Gambe','Schiena','Petto','Spalle','Bicipiti','Tricipiti','Addome','Polpacci','Altro','Da classificare'];
const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/[\s_-]+/g,' ');
const clone=x=>JSON.parse(JSON.stringify(x));
const localDate=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
let seq=0;const uid=()=>Date.now().toString(36)+'-'+(++seq).toString(36)+'-'+Math.random().toString(36).slice(2,8);
const cat=(name,group,reps=8,rir=[3,2,2],rest=120,step=2.5,note='')=>({name,group,reps,rir,rest,step,note});
const library=[
cat('Squat tradizionale','Gambe',3,[3,3,2,2],240,2.5,'Concentrica esplosiva · 3–4 avvicinamenti'),
cat('Anderson Squat','Gambe',3,[4,4,3,3],180,2.5,'Pin al parallelo circa · pausa 2 s · massima intenzione esplosiva'),
cat('Super Leg Press','Gambe',6,[3,2,2],180,10),
cat('RDL multipower con carrelli','Gambe',8,[3,2,2],150,2.5,'Eccentrica controllata'),
cat('Leg Curl','Gambe',8,[2,2,1],120,5),cat('Leg Extension','Gambe',10,[3,2,2],120,5),cat('Hip Thrust','Gambe',8,[3,2,2],150,5),cat('Squat al multipower','Gambe',6,[3,2,2],180),cat('Pause Squat','Gambe',4,[3,2,2],180),cat('Hack Squat','Gambe',8,[3,2,2],180),cat('Leg Press 45°','Gambe',8,[3,2,2],180,10),cat('RDL bilanciere','Gambe',8,[3,2,2],150),cat('RDL B-stance','Gambe',8,[3,2,2],120),cat('Affondi bulgari','Gambe'),cat('Abductor machine','Gambe',12,[3,2,2],90,5),cat('Adductor machine','Gambe',12,[3,2,2],90,5),cat('Slanci al cavo','Gambe',12,[3,2,2],90),cat('Calf raise','Polpacci',12,[3,2,2],90,5),
cat('Lat machine presa larga','Schiena',8,[3,2,2],150),cat('Pulley singolo','Schiena',8,[3,2,2],120),cat('Pullover al cavo con corda','Schiena',10,[2,2,1],90),cat('Rematore bilanciere','Schiena',8,[3,2,2],150),cat('Chest supported row','Schiena',8,[3,2,2],120),cat('Lat machine presa stretta','Schiena',8,[3,2,2],150),cat('Trazioni','Schiena',6,[3,2,2],150),cat('Stacco da terra','Schiena',5,[3,2,2],180),
cat('Curl bilanciere EZ','Bicipiti',8,[3,2,1],120),cat('Curl manubri panca 45°','Bicipiti',8,[2,2,1],90),cat('Hammer curl','Bicipiti',10,[3,2,2],90),cat('Curl al cavo','Bicipiti',10,[3,2,2],90),
cat('Panca piana','Petto',6,[3,2,2],180),cat('Panca piana al multipower','Petto',3,[3,3,2,2],240,5,'Dischi totali, escluso il carrello; dividi il carico per due per i kg per lato.'),cat('Dead Stop Bench Press','Petto',3,[4,4,3,3],180),cat('Dead Stop Bench Press al multipower','Petto',3,[4,4,3,3],180,5,'Dischi totali, escluso il carrello; dividi il carico per due per ottenere i kg per lato.'),cat('Distensioni inclinate con manubri','Petto',6,[3,2,2],180,2),cat('Distensioni su panca inclinata','Petto',8,[3,2,2],150),cat('Croci ai cavi','Petto',12,[2,2,1],90),cat('Chest press','Petto',8,[3,2,2],150),cat('Pec deck','Petto',12,[3,2,2],90),cat('Pectoral Machine Technogym','Petto',10,[3,2,1],120,5,'Avambracci appoggiati ai cuscinetti; movimento controllato.'),cat('Push-up','Petto',10,[3,2,2],90),
cat('Shoulder press manubri','Spalle',6,[3,2,2],180),cat('Alzate laterali','Spalle',12,[2,2,1],90),cat('Reverse pec deck','Spalle',12,[2,2,1],90),cat('Alzate laterali al cavo','Spalle',12,[3,2,2],90),cat('Alzate frontali','Spalle',12,[3,2,2],90),cat('Military press','Spalle',6,[3,2,2],150),cat('Face pull','Spalle',12,[3,2,2],90),
cat('Estensioni tricipiti al cavo','Tricipiti',10,[3,2,1],90),cat('Pushdown','Tricipiti',10,[3,2,2],90),cat('French press','Tricipiti',10,[3,2,2],90),
cat('Crunch al cavo','Addome',12,[3,2,2],90),cat('Reverse crunch','Addome',12,[3,2,2],90,1),cat('Crunch','Addome',12,[3,2,2],90,1),cat('Leg raise','Addome',12,[3,2,2],90,1)
];
const legacy={
legs:['Squat tradizionale','Anderson Squat','Super Leg Press','RDL multipower con carrelli','Leg Curl'],
back:['Lat machine presa larga','Pulley singolo','Pullover al cavo con corda','Curl bilanciere EZ','Curl manubri panca 45°'],
chest:['Panca piana','Distensioni su panca inclinata','Croci ai cavi'],
shoulders:['Shoulder press manubri','Alzate laterali','Reverse pec deck','Estensioni tricipiti al cavo'],
core:['Crunch al cavo','Reverse crunch']
};
const rules=[
[/calf|polpacc/,'Polpacci'],[/reverse pec|rear delt|face pull|alzate lateral|alzate frontal|shoulder|military|overhead press|deltoid/,'Spalle'],
[/leg curl|leg extension|leg press|legpress|squat|rdl|romanian|rumeno|hip thrust|hipthrust|femorali|glute|affond|lunge|abductor|adductor|step up|leg ext|good morning|stacch.*tes/,'Gambe'],
[/lat machine|lat pull|pulley|pullover|pull over|remator|row|trazion|pull up|stacco da terra|deadlift|dorsal/,'Schiena'],
[/tricip|pushdown|push down|french press|skull crush/,'Tricipiti'],[/bicip|hammer curl|curl/,'Bicipiti'],
[/panca|bench press|chest press|croci|pec deck|push up|petto/,'Petto'],[/crunch|addom|leg raise|sit up|ab wheel|plank/,'Addome']
];
function classify(name,custom=[]){
 let n=normalize(name);let found=custom.find(x=>normalize(x.name)===n)||library.find(x=>normalize(x.name)===n);
 if(found)return found.group;
 for(let [r,g] of rules)if(r.test(n))return g;
 return 'Da classificare';
}
function lookup(name,custom=[]){
 let n=normalize(name);let found=custom.find(x=>normalize(x.name)===n)||library.find(x=>normalize(x.name)===n);
 if(found){let base=library.find(x=>normalize(x.name)===n)||cat(found.name,found.group);return {...base,...found};}
 return cat(String(name).trim(),classify(name,custom));
}
function emptySet(e={},i=0,kind='work'){
 return {id:uid(),kind,kg:'',reps:'',rir:'',rest:e.rest??120,actual:null,status:'pending',targetReps:e.reps??8,targetRir:e.rir?.[i]??e.rir?.at(-1)??2};
}
function newExercise(name,custom=[],group){
 let e=lookup(name,custom);return {id:uid(),name:e.name,group:group||e.group,note:e.note||'',step:e.step??2.5,sets:e.rir.map((_,i)=>emptySet(e,i))};
}
function newSession(){return {id:uid(),date:localDate(),startedAt:Date.now(),finishedAt:null,title:'',note:'',timer:null,exercises:[]};}
// Optional workout preset; nothing is counted until the user completes each set.
function chestPreset(){
 const s=newSession();s.preset='chest-strength';s.presetVersion=5;s.title='Petto · Strength & Power';
 s.note='Carichi indicativi, non obbligatori: non aumentare se il RIR è inferiore al target o la tecnica peggiora. Panca libera: peso totale incluso bilanciere; Pin Press al multipower: dischi totali escluso carrello; manubri: per manubrio; cavi: per lato. I kg dei macchinari non sono direttamente confrontabili.';
 const make=(name,note,warm,work)=>{
  let e=newExercise(name,[],'Petto');e.note=note;
  e.sets=[...warm.map(([kg,reps,rest])=>({...emptySet({reps,rest},0,'warmup'),targetKg:kg,targetReps:reps,targetRir:'',kg,reps,rir:''})),
  ...work.map(([kg,reps,rir,rest])=>({...emptySet({reps,rir:[rir],rest},0,'work'),targetKg:kg,targetReps:reps,targetRir:rir,kg,reps,rir:''}))];
  return e;
 };
 s.exercises=[
 make('Panca piana','Bilanciere incluso. Discesa controllata, risalita con massima intenzione esplosiva. Parti da 85 kg solo se l’avvicinamento è fluido. Passa a 87,5 kg dalla S3 soltanto con RIR e tecnica adeguati. Se S1 è RIR 2 o meno, riduci a 82,5–80 kg. Usa spotter o fermi.',[[60,4,90],[70,2,120],[80,1,180]],[[85,3,3,240],[85,3,3,240],[87.5,3,2,240],[87.5,3,2,240]]),
 make('Dead Stop Bench Press al multipower','Dischi totali, escluso il carrello. Fermi simmetrici e adeguati; prova a carrello scarico. Ogni ripetizione: appoggia sui pin, fermo 2 s, spinta esplosiva, ritorno controllato. S3–S4: 80 kg totali (40/lato); valuta 85 kg (42,5/lato) solo se RIR e velocità lo consentono. Riduci se la tecnica peggiora.',[[50,4,60],[70,2,120]],[[80,3,4,180],[80,3,4,180],[80,3,3,180],[80,3,3,180]]),
 make('Distensioni inclinate con manubri','Kg per singolo manubrio. Panca 15–30°, eccentrica 2–3 s. Adatta il carico alla fatica.',[[14,6,90]],[[20,6,3,180],[22,6,2,180],[22,6,2,180]]),
 make('Croci ai cavi','Kg per lato. Allungamento controllato, nessun cedimento; adatta il peso alla macchina.',[],[[7.5,10,3,90],[10,10,2,90],[10,10,1,90]])
 ];
 return s;
}
// Update planned sets without rewriting completed/skipped sets, custom values or history.
function refreshChestDraft(s){
 if(s.preset!=='chest-strength')return false;
 let changed=(s.presetVersion??1)<4;
 const oldRows={"Panca piana":[["warmup",20,10,"",60],["warmup",40,6,"",60],["warmup",55,4,"",90],["warmup",65,2,"",120],["warmup",70,1,"",180],["work",77.5,3,3,240],["work",80,3,3,240],["work",80,3,2,240],["work",80,3,2,240]],"Dead Stop Bench Press":[["warmup",30,5,"",60],["warmup",45,3,"",120],["work",55,3,4,180],["work",55,3,4,180],["work",60,3,3,180],["work",60,3,3,180]]};
 const oldNotes={"Panca piana":"Bilanciere incluso. Discesa controllata, risalita con massima intenzione esplosiva. S4: 80 kg; 82,5 solo se RIR e tecnica lo consentono. Se S1 è già RIR 2, non aumentare.","Dead Stop Bench Press":"Partenza dai fermi, circa 2–5 cm sopra il petto se stabile. Pausa 2 s sui pin, spinta esplosiva. Utilizza fermi di sicurezza adeguati e, se possibile, assistenza. Carico indicativo."};
 const preset=chestPreset();
 for(const e of s.exercises){
  if(e.name==='Dead Stop Bench Press'&&e.sets.length===6&&e.sets.every(x=>x.status==='pending'&&x.actual==null&&x.rir===''&&x.kg===x.targetKg&&x.reps===x.targetReps&&s.timer?.setId!==x.id)){
   const smith=preset.exercises.find(v=>v.name==='Dead Stop Bench Press al multipower');
   if(smith){e.name=smith.name;e.note=smith.note;e.step=5;e.sets=e.sets.map((x,i)=>({...smith.sets[i],id:x.id}));changed=true;}
  }
  const before=oldRows[e.name],after=preset.exercises.find(v=>v.name===e.name);
  if(!before||!after)continue;
  if(e.note===oldNotes[e.name]){e.note=after.note;changed=true;}
  if(e.name==='Panca piana'&&(s.presetVersion??1)<3){
   // Recognize both earlier five-warmup layouts by their planned values, not by row position.
   const obsolete=[[20,10,60],[40,6,60]];
   const pristine=x=>x.status==='pending'&&x.actual==null&&x.rir===''&&x.kg===x.targetKg&&x.reps===x.targetReps&&s.timer?.setId!==x.id;
   const matches=(x,k,r,t)=>x.kind==='warmup'&&x.targetKg===k&&x.targetReps===r&&x.targetRir===''&&x.rest===t;
   e.sets=e.sets.filter(x=>{const remove=pristine(x)&&obsolete.some(([k,r,t])=>matches(x,k,r,t));if(remove)changed=true;return !remove;});
   const replacements=[[55,4,60],[65,2,70],[72.5,2,70],[70,1,80]];
   for(const x of e.sets){
    if(x.kind!=='warmup'||x.status!=='pending'||x.actual!=null||s.timer?.setId===x.id)continue;
    const row=replacements.find(([kg,reps])=>x.targetKg===kg&&x.targetReps===reps&&x.targetRir==='');
    if(!row)continue;
    if(pristine(x))x.kg=row[2];
    x.targetKg=row[2];changed=true;
   }
  }
  const seen={warmup:0,work:0};
  for(const x of e.sets){
   const ordinal=seen[x.kind]++;
   if(e.name==='Panca piana'&&x.kind==='warmup')continue;
   const old=before.filter(v=>v[0]===x.kind)[ordinal];
   const next=after.sets.filter(v=>v.kind===x.kind)[ordinal];
   if(!old||!next||x.status!=='pending'||x.actual!=null||x.targetKg!==old[1]||x.targetReps!==old[2]||x.targetRir!==old[3]||x.targetKg===next.targetKg)continue;
   // Change the plan even if an actual field was edited. Replace the proposed input only if still pristine.
   if(x.kg===old[1]&&x.reps===old[2]&&x.rir==='')x.kg=next.kg;
   x.targetKg=next.targetKg;changed=true;
  }
 }
 s.presetVersion=Math.max(s.presetVersion??1,4);
 if(s.date===localDate()&&refreshDeadStopPlan(s))changed=true;
 return changed;
}
// Update the current plan only. Recorded sets, actual recoveries, other exercises and timers stay intact.
function refreshDeadStopPlan(s){
 const e=s.exercises.find(x=>x.name==='Dead Stop Bench Press al multipower');
 if(!e)return false;
 const oldNote="Registra il peso dei dischi totali, escluso il carrello. Fermi simmetrici e adeguati; prova a carrello scarico, pausa 2 s, spinta esplosiva. Riduci il carico se la tecnica o il RIR peggiorano. I kg per lato sono metà del totale.";
 const plan=chestPreset().exercises.find(x=>x.name===e.name);
 let changed=false;
 if(e.note===oldNote){e.note=plan.note;changed=true;}
 else if(!e.note.includes('S3–S4: 80 kg totali')){e.note+=(e.note?' — ':'')+'S3–S4: 80 kg totali (40/lato); valuta 85 kg (42,5/lato) solo con velocità e RIR adeguati. Fermo 2 s sui pin ad ogni ripetizione.';changed=true;}
 for(const kind of ['warmup','work']){
  const rows=e.sets.filter(x=>x.kind===kind),targets=plan.sets.filter(x=>x.kind===kind);
  for(let i=0;i<Math.min(rows.length,targets.length);i++){
   const x=rows[i],next=targets[i];
   if(x.status!=='pending'||x.actual!=null||s.timer?.setId===x.id)continue;
   const previousKg=kind==='warmup'?[20,40][i]:70;
   const previousReps=kind==='warmup'?[5,3][i]:3;
   // Only update rows that still match the old preset. Keep manual edits as entered.
   if(x.targetKg!==previousKg||x.targetReps!==previousReps||x.targetRir!==next.targetRir)continue;
   const pristine=(x.kg===''||x.kg===x.targetKg)&&(x.reps===''||x.reps===x.targetReps)&&x.rir==='';
   x.targetKg=next.targetKg;x.targetReps=next.targetReps;
   if(pristine){x.kg=next.kg;x.reps=next.reps;}
   changed=true;
  }
 }
 if(s.preset==='chest-strength'&&(s.presetVersion??1)<5){s.presetVersion=5;changed=true;}
 return changed;
}
// A local-only, user-confirmed entry. The actual result is never shipped in the public preset.
function parseSmithEntry(code){
 const parts=String(code??'').trim().split(';').map(v=>v.trim().replace(',','.'));
 if(parts.length<4||parts.length>13||(parts.length-1)%3!==0||parts.some(v=>!/^\d+(?:\.\d+)?$/.test(v)))throw Error('Formato: kg totali; ripetizioni; RIR (per ciascuna serie); kg prossime serie.');
 const values=parts.map(Number),nextKg=values.pop(),entries=[];
 for(let i=0;i<values.length;i+=3){
  const [kg,reps,rir]=values.slice(i,i+3);
  if(kg<=0||kg>1000||!Number.isInteger(reps)||reps<1||reps>100||rir<0||rir>20)throw Error('Controlla i valori delle serie.');
  entries.push({kg,reps,rir});
 }
 if(nextKg<0||nextKg>1000)throw Error('Controlla il carico delle prossime serie.');
 return {...entries[0],entries,nextKg};
}
function smithExercise(s){return s.exercises.find(e=>e.name==='Dead Stop Bench Press al multipower'||e.name==='Dead Stop Bench Press');}
function smithConflicts(s,data){
 const e=smithExercise(s);if(!e)throw Error('Esercizio non trovato nella sessione.');
 const work=e.sets.filter(x=>x.kind==='work'),entries=data.entries??[{kg:data.kg,reps:data.reps,rir:data.rir}];
 if(work.length<entries.length)throw Error('La scheda non contiene abbastanza serie allenanti.');
 return entries.map((v,i)=>({v,i,x:work[i]})).filter(({v,x})=>x.status==='done'&&(x.kg!==v.kg||x.reps!==v.reps||x.rir!==v.rir)).map(({i})=>i+1);
}
function applySmithEntry(s,data,replaceActual=false){
 const e=smithExercise(s),conflicts=smithConflicts(s,data);
 if(conflicts.length&&!replaceActual)throw Error('Valori effettivi differenti nelle serie '+conflicts.join(', ')+'.');
 const entries=data.entries??[{kg:data.kg,reps:data.reps,rir:data.rir}];
 const work=e.sets.filter(x=>x.kind==='work'),first=work[0],priorDone=first.status==='done';
 e.name='Dead Stop Bench Press al multipower';e.group='Petto';e.step=5;
 if(!e.note.includes('dischi totali')&&!e.note.includes('peso dei dischi'))e.note=(e.note?e.note+' — ':'')+'Multipower: dischi totali, escluso carrello. Fermi simmetrici e adeguati; pausa 2 s, spinta esplosiva.';
 for(let i=0;i<entries.length;i++){
  const x=work[i],v=entries[i],already=x.status==='done';
  Object.assign(x,{kg:v.kg,reps:v.reps,rir:v.rir,status:'done'});
  if(!already)x.actual=null;
 }
 // If a recovery attached to an earlier imported set is still running, close it
 // without assigning a fabricated recovery duration. Never touch another exercise's timer.
 if(entries.length>1&&work.slice(0,entries.length-1).some(x=>x.id===s.timer?.setId))s.timer=null;
 for(const x of work.slice(entries.length)){
  if(x.status!=='pending'||x.actual!=null||s.timer?.setId===x.id)continue;
  const untouched=(x.kg===''||x.kg===x.targetKg)&&x.rir===''&&(x.reps===''||x.reps===x.targetReps);
  x.targetKg=data.nextKg;if(untouched)x.kg=data.nextKg;
 }
 return {exercise:e,first,alreadyRecorded:priorDone,recorded:entries.length};
}
// Main Smith bench: private import of warmups and working sets, using total plates.
function parseBenchEntry(code){
 const parts=String(code??'').trim().split(';').map(x=>x.trim().replace(',','.'));
 if(parts.length!==11||parts.some(x=>!/^\d+(?:\.\d+)?$/.test(x)))throw Error('Formato: kg;rip;kg;rip;kg;rip;RIR;kg;rip;RIR;kg prossime serie.');
 const n=parts.map(Number);
 const warmups=[{kg:n[0],reps:n[1],rir:''},{kg:n[2],reps:n[3],rir:''}];
 const entries=[{kg:n[4],reps:n[5],rir:n[6]},{kg:n[7],reps:n[8],rir:n[9]}];
 if([...warmups,...entries].some(x=>x.kg<0||x.kg>1000||!Number.isInteger(x.reps)||x.reps<1||x.reps>100||x.rir!==''&&(x.rir<0||x.rir>20))||n[10]<0||n[10]>1000)throw Error('Controlla i valori inseriti.');
 return {warmups,entries,nextKg:n[10]};
}
function mainBench(s){return s.exercises.find(e=>['panca piana al multipower','panca piana al multi','panca piana','panca piana bilanciere'].includes(normalize(e.name)));}
function benchConflicts(s,data){
 const e=mainBench(s);if(!e)return [];
 const out=[];
 for(const [kind,rows,prefix] of [['warmup',data.warmups,'A'],['work',data.entries,'S']]){
  const sets=e.sets.filter(x=>x.kind===kind);
  rows.forEach((v,i)=>{const x=sets[i];if(x?.status==='done'&&(x.kg!==v.kg||x.reps!==v.reps||(v.rir!==''&&x.rir!==v.rir)))out.push(prefix+(i+1));});
 }
 return out;
}
function applyBenchEntry(s,data,replaceActual=false){
 const conflicts=benchConflicts(s,data);
 if(conflicts.length&&!replaceActual)throw Error('Dati diversi nelle serie '+conflicts.join(', ')+'.');
 let e=mainBench(s);
 if(!e){e=newExercise('Panca piana al multipower',[],'Petto');s.exercises.unshift(e);}
 const wasFree=normalize(e.name)==='panca piana'||normalize(e.name)==='panca piana bilanciere';
 e.name='Panca piana al multipower';e.group='Petto';e.step=5;
 if(wasFree||!e.note.includes('dischi totali'))e.note='Dischi totali, escluso il carrello; per lato = metà. Movimento completo controllato e concentrica esplosiva. Fermi simmetrici; recupero allenante 240 s.';
 const warm=e.sets.filter(x=>x.kind==='warmup'),work=e.sets.filter(x=>x.kind==='work');
 const restWarm=[90,120],targetRirs=[3,3,2,2];
 for(let i=0;i<data.warmups.length;i++){
  const v=data.warmups[i],x=warm[i]??emptySet({reps:v.reps,rest:restWarm[i]},0,'warmup');
  const done=x.status==='done';
  Object.assign(x,{kind:'warmup',targetKg:v.kg,targetReps:v.reps,targetRir:'',kg:v.kg,reps:v.reps,rir:done?x.rir:'',status:'done',rest:done?x.rest:restWarm[i]});
  if(!done)x.actual=null;
  warm[i]=x;
 }
 // Only drop obsolete, untouched planned warmups from the old bench.
 const keptWarm=warm.filter((x,i)=>i<data.warmups.length||x.status!=='pending'||x.actual!=null||x.rir!==''||x.kg!==x.targetKg||x.reps!==x.targetReps||s.timer?.setId===x.id);
 for(let i=0;i<Math.max(4,data.entries.length);i++){
  let x=work[i];if(!x){x=emptySet({reps:3,rir:[targetRirs[i]??2],rest:240},0,'work');work[i]=x;}
  if(i<data.entries.length){
   const v=data.entries[i],done=x.status==='done';
   Object.assign(x,{targetKg:v.kg,targetReps:3,targetRir:targetRirs[i]??2,kg:v.kg,reps:v.reps,rir:v.rir,status:'done',rest:done?x.rest:240});
   if(!done)x.actual=null;
  }else if(x.status==='pending'){
   const pristine=(x.kg===''||x.kg===x.targetKg)&&(x.reps===''||x.reps===x.targetReps)&&x.rir===''&&x.actual==null;
   x.targetKg=data.nextKg;x.targetReps=3;x.targetRir=targetRirs[i]??2;
   if(pristine){x.kg=data.nextKg;x.reps=3;x.rest=240;}
  }
 }
 e.sets=[...keptWarm,...work];
 const latest=work[data.entries.length-1];
 // Preserve the most recent recovery if already running. Don't fabricate an elapsed recovery.
 if(s.timer?.setId&&e.sets.some(x=>x.id===s.timer.setId)&&s.timer.setId!==latest.id)s.timer=null;
 return {exercise:e,recorded:data.warmups.length+data.entries.length};
}
// General local session patch: only explicit rows are touched. No personal data in the app source.
function parseSessionPatch(raw){
 const p=JSON.parse(raw);
 if(!p||p.type!=='strength-update'||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Array.isArray(p.exercises)||!p.exercises.length||p.exercises.length>20)throw Error('Codice aggiornamento non valido.');
 const validN=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 for(const e of p.exercises){
  if(typeof e.name!=='string'||!e.name.trim()||e.name.length>120||!categories.includes(e.group)||e.aliases!==undefined&&(!Array.isArray(e.aliases)||e.aliases.some(a=>typeof a!=='string'||a.length>120))||e.note!==undefined&&(typeof e.note!=='string'||e.note.length>500))throw Error('Esercizio non valido.');
  for(const [key,kind] of [['warmup','warmup'],['work','work'],['plan','work']]){
   const rows=e[key]??[];
   if(!Array.isArray(rows)||rows.length>30||new Set(rows.map(x=>x[0])).size!==rows.length)throw Error('Serie non valide.');
   for(const x of rows){
    if(!Array.isArray(x)||x.length<5||x.length>7||!Number.isInteger(x[0])||!validN(x[0],1,30)||!validN(x[1],0,2000)||!Number.isInteger(x[2])||!validN(x[2],1,100)||!(kind==='warmup'&&x[3]===null)&&!validN(x[3],0,20)||!Number.isInteger(x[4])||!validN(x[4],0,3600)||x[5]!=null&&!validN(x[5],0,86400)||x[6]!=null&&!validN(x[6],0,0.99))throw Error('Valori serie non validi.');
   }
  }
  if((e.plan??[]).some(row=>(e.work??[]).some(x=>x[0]===row[0])))throw Error('Serie effettiva e target sovrapposti.');
 }
 return p;
}
function applySessionPatch(s,p,allowConflict=false){
 if(s.date!==p.date)throw Error('Data della sessione non corrispondente.');
 const copy=clone(s),conflicts=[],changes=[];
 for(const item of p.exercises){
  const n=normalize(item.name),aliases=(item.aliases??[]).map(normalize);
  let e=copy.exercises.find(x=>normalize(x.name)===n);
  if(!e){
   // A substitution must never relabel logged sets belonging to a different exercise.
   e=copy.exercises.find(x=>aliases.includes(normalize(x.name))&&x.sets.every(y=>(y.status==='pending'||y.status==='skip')&&y.actual==null&&copy.timer?.setId!==y.id));
   if(e){e.name=item.name;e.group=item.group;e.note=item.note??'';e.step=lookup(item.name).step??2.5;
    // Unused targets belong to the old exercise; reset only that unused exercise.
    e.sets=[];
   }else{e=newExercise(item.name,[],item.group);e.sets=[];copy.exercises.push(e);}
  }
  if(item.note&&!e.note.includes(item.note))e.note=[e.note,item.note].filter(Boolean).join(' — ').slice(0,500);
  const warm=e.sets.filter(x=>x.kind==='warmup'),work=e.sets.filter(x=>x.kind==='work');
  for(const [key,rows,kind] of [['warmup',warm,'warmup'],['work',work,'work'],['plan',work,'work']]){
   for(const [number,kg,reps,rir,rest,actual,partial] of item[key]??[]){
    const i=number-1;while(rows.length<=i)rows.push(emptySet({reps,rir:[rir??2],rest},0,kind));
    const x=rows[i];
    if(key==='plan'){
     if(x.status!=='pending'||x.actual!=null||copy.timer?.setId===x.id)continue;
     // Keep a manually entered pending load/rep/RIR if present.
     const pristine=(x.kg===''||x.kg===x.targetKg)&&(x.reps===''||x.reps===x.targetReps)&&x.rir==='';
     x.targetKg=kg;x.targetReps=reps;x.targetRir=rir;x.rest=rest;
     if(pristine){x.kg=kg;x.reps=reps;}
     continue;
    }
    const done=x.status==='done';
    const differs=done&&(x.kg!==kg||x.reps!==reps||(rir!==null&&x.rir!==rir)||x.rest!==rest||(actual!=null&&x.actual!=null&&x.actual!==actual));
    if(differs)conflicts.push(item.name+' '+(kind==='warmup'?'A':'S')+number);
    Object.assign(x,{kg,reps,rir:rir===null?(done?x.rir:''):rir,rest,status:'done'});
    if(actual!=null)x.actual=actual;else if(!done)x.actual=null;
    if(partial!=null)x.partialReps=partial;
    changes.push(item.name+' '+(kind==='warmup'?'A':'S')+number);
   }
  }
  e.sets=[...warm,...work];
 }
 if(!validSession(copy))throw Error('Aggiornamento non valido: dati originali conservati.');
 if(conflicts.length&&!allowConflict)return {conflicts,changes,session:null};
 return {conflicts,changes,session:copy};
}
function patchCandidates(db,p){
 const related=s=>s.exercises.some(e=>p.exercises.some(x=>normalize(x.name)===normalize(e.name)||(x.aliases??[]).some(a=>normalize(a)===normalize(e.name))));
 const rows=[...db.drafts.map(session=>({session,source:'draft'})),...db.history.filter(h=>!db.drafts.some(d=>d.id===h.id)).map(session=>({session,source:'history'}))];
 return rows.filter(x=>x.session.date===p.date||related(x.session)||x.session.id===db.activeId)
  .sort((a,b)=>Number(b.session.date===p.date)-Number(a.session.date===p.date)||Number(related(b.session))-Number(related(a.session))||Number(b.session.id===db.activeId)-Number(a.session.id===db.activeId)||b.session.date.localeCompare(a.session.date))
  .map(x=>({...x,exact:x.session.date===p.date,related:related(x.session)}));
}
function mergePatchTarget(target,p,allowConflict=false,correctDate=false){
 if(target.session.date!==p.date&&!correctDate)throw Error('Conferma prima la correzione della data.');
 const base=clone(target.session);
 if(correctDate)base.date=p.date;
 const result=applySessionPatch(base,p,allowConflict);
 if(result.session&&target.source==='history'){
  result.session.timer=null;
  for(const e of result.session.exercises)for(const x of e.sets)if(x.status==='pending')x.status='skip';
  if(!validSession(result.session))throw Error('Archivio non valido dopo aggiornamento.');
 }
 return result;
}
const isNum=(v)=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const isDone=x=>x?.status==='done'&&isNum(x.kg)&&Number.isInteger(x.reps)&&x.reps>0&&(isNum(x.rir)||x.kind==='warmup'&&x.rir==='');
const workSets=e=>e.sets.filter(x=>x.kind!=='warmup'&&isDone(x));
const doneCount=s=>s.exercises.reduce((n,e)=>n+e.sets.filter(isDone).length,0);
const totalCount=s=>s.exercises.reduce((n,e)=>n+e.sets.length,0);
const workingCount=s=>s.exercises.reduce((n,e)=>n+workSets(e).length,0);
const volume=e=>workSets(e).reduce((n,x)=>n+x.kg*x.reps,0);
function groupsFor(s){
 let counts=new Map();
 for(let e of s.exercises){let n=workSets(e).length;if(n)counts.set(e.group,(counts.get(e.group)||0)+n);}
 return Array.from(counts,([group,sets])=>({group,sets})).sort((a,b)=>b.sets-a.sets||categories.indexOf(a.group)-categories.indexOf(b.group));
}
function titleFor(s){return s.title.trim()||groupsFor(s).map(x=>x.group).join(' · ')||'Allenamento libero';}
function validTimer(t,s){
 return t==null||t&&isNum(t.start)&&isNum(t.end)&&t.end>=t.start&&(!t.setId||s.exercises.some(e=>e.sets.some(x=>x.id===t.setId)));
}
function validSet(x){
 return x&&(x.partialReps==null||isNum(x.partialReps)&&x.partialReps<1)&&(x.targetKg==null||isNum(x.targetKg))&&typeof x.id==='string'&&['work','warmup'].includes(x.kind)&&['pending','done','skip'].includes(x.status)&&['kg','reps','rir','rest','targetReps','targetRir'].every(k=>x[k]===''||isNum(x[k]))&&(x.actual==null||isNum(x.actual))&&(x.status!=='done'||isDone(x));
}
function validSession(s){
 return s&&typeof s.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s.date)&&typeof s.title==='string'&&typeof s.note==='string'&&Array.isArray(s.exercises)&&s.exercises.every(e=>e&&typeof e.id==='string'&&typeof e.name==='string'&&!!e.name.trim()&&categories.includes(e.group)&&typeof e.note==='string'&&isNum(e.step)&&Array.isArray(e.sets)&&e.sets.every(validSet))&&validTimer(s.timer,s);
}
function freshDb(){return {version:3,activeId:null,drafts:[],history:[],custom:[]};}
function validDb(d){return d&&d.version===3&&Array.isArray(d.history)&&Array.isArray(d.drafts)&&d.history.every(validSession)&&d.drafts.every(validSession)&&Array.isArray(d.custom)&&d.custom.every(e=>e&&typeof e.name==='string'&&categories.includes(e.group))&&(d.activeId===null||d.drafts.some(x=>x.id===d.activeId));}
function migrateSession(old,archived=false){
 if(validSession(old))return clone(old);
 let names=legacy[old?.group??'legs'];if(!names||!Array.isArray(old?.sets)||old.sets.length!==names.length||typeof old.id!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(old.date))throw Error('Formato sessione precedente non valido');
 let s={id:old.id,date:old.date,startedAt:null,finishedAt:null,title:'',note:'',timer:null,exercises:names.map((name,i)=>{
  let e=newExercise(name);let def=lookup(name);
  if(!Array.isArray(old.sets[i]))throw Error('Serie precedenti non valide');
  e.sets=old.sets[i].map((x,j)=>{if(!x||!['pending','done','skip'].includes(x.status))throw Error('Stato precedente non valido');let out={...emptySet(def,j),kg:x.kg,reps:x.reps,rir:x.rir,rest:x.rest,actual:x.actual??null,status:x.status};if(out.status==='done'&&!isDone(out)){if(out.reps===0)out.status='skip';else throw Error('Serie precedente incompleta');}if(!validSet(out))throw Error('Dati precedenti non validi');return out;});return e;
 })};
 if(!archived&&old.timer&&isNum(old.timer.start)&&isNum(old.timer.end)){
 let row=old.timer.row;let setId=row?s.exercises[row[0]]?.sets[row[1]]?.id:null;
 s.timer={start:old.timer.start,end:old.timer.end,setId:setId??null,label:typeof old.timer.label==='string'?old.timer.label:'Recupero in corso'};
 }
 if(!validSession(s))throw Error('Sessione precedente non valida');return s;
}
function hasData(s){return s.exercises.some(e=>e.sets.some(x=>x.status!=='pending'||x.kg!==''||x.reps!==''||x.rir!==''))||!!s.title||!!s.note;}
function migrate(old){
 if(validDb(old))return clone(old);
 if(!old||!Array.isArray(old.history))throw Error('Backup non riconosciuto');
 let d=freshDb();d.history=old.history.map(h=>migrateSession(h,true));let byId=new Map();
 for(let draft of Object.values(old.drafts||{})){let s=migrateSession(draft);if(hasData(s)||s.timer)byId.set(s.id,s);}
 if(old.current){let s=migrateSession(old.current);if(hasData(s)||s.timer){byId.set(s.id,s);d.activeId=s.id;}}
 d.drafts=[...byId.values()].filter(s=>!d.history.some(h=>h.id===s.id&&JSON.stringify(h.exercises.map(e=>e.sets.map(({id,...x})=>x)))===JSON.stringify(s.exercises.map(e=>e.sets.map(({id,...x})=>x)))&&!s.timer));
 if(!d.drafts.some(s=>s.id===d.activeId))d.activeId=d.drafts.at(-1)?.id??null;
 return d;
}
function finalize(s){
 if(!doneCount(s))throw Error('Completa almeno una serie prima di salvare.');
 let h=clone(s);h.timer=null;h.finishedAt=Date.now();
 h.exercises=h.exercises.filter(e=>e.sets.some(isDone));h.exercises.forEach(e=>e.sets.forEach(x=>{if(x.status==='pending')x.status='skip';}));
 return h;
}
function repeat(s){
 let out=newSession();out.title=s.title;out.exercises=s.exercises.map(e=>({...clone(e),id:uid(),sets:e.sets.map(x=>({...emptySet({reps:x.targetReps,rir:[x.targetRir],rest:x.rest},0,x.kind),targetReps:x.targetReps>0?x.targetReps:isDone(x)?x.reps:8,targetRir:x.targetRir,...(x.targetKg!=null?{targetKg:x.targetKg}:{})}))}));return out;
}
// Recommendations are local, conservative and specific to the exact exercise/variant.
function latest(history,name,excludeId,throughDate='9999-12-31'){
 const n=normalize(name);
 return history.filter(s=>s.id!==excludeId&&s.date<=throughDate).slice()
  .sort((a,b)=>b.date.localeCompare(a.date)||(b.finishedAt||0)-(a.finishedAt||0))
  .map(s=>({session:s,exercises:s.exercises.filter(e=>normalize(e.name)===n)}))
  .filter(x=>x.exercises.some(e=>workSets(e).length));
}
function sameKindRows(entry,kind){return entry?.exercises.flatMap(e=>e.sets.filter(x=>x.kind===kind))??[];}
function recordedAt(entry,kind,i){const x=sameKindRows(entry,kind)[i];return isDone(x)?x:null;}
function roundedKg(kg){return Math.max(0,Math.round(kg*100)/100);}
function loadAdvice(source,targetReps,targetRir,step){
 const miss=Math.max(0,targetReps-source.reps);
 const deficit=isNum(source.rir)?Math.max(0,targetRir-source.rir):0;
 if(miss>0||deficit>=1){
  const severe=miss>=2||deficit>=2||(source.rir===0&&targetRir>0);
  const decrease=severe?Math.max(step,Math.ceil(source.kg*0.075/step)*step):step;
  return {kg:roundedKg(source.kg-decrease),direction:'reduce',reason:miss>0?'Ripetizioni sotto il target: riduci il carico.':'RIR sotto il target: riduci il carico.'};
 }
 return {kg:source.kg,direction:'hold',reason:'Consolida il carico rispettando ripetizioni e RIR.'};
}
function suggestion(s,e,x,history,recent){
 if(x.status!=='pending')return null;
 const kind=x.kind,i=e.sets.filter(a=>a.kind===kind).indexOf(x);
 if(i<0)return null;
 const hist=recent??latest(history,e.name,s.id,s.date);
 const targetReps=x.targetReps>0?x.targetReps:8;
 const targetRir=isNum(x.targetRir)?x.targetRir:2;
 const step=isNum(e.step)&&e.step>0?e.step:2.5;
 const last=recordedAt(hist[0],kind,i),prior=recordedAt(hist[1],kind,i);
 if(kind==='warmup'){
  if(isNum(x.targetKg))return {kg:x.targetKg,source:last,origin:'Avvicinamento programmato',direction:'plan',reason:'Mantieni l’avvicinamento senza accumulare fatica.',targetReps,targetRir,historyDate:last?hist[0].session.date:null,trend:null};
  if(!last)return null;
  const kg=last.reps<targetReps?roundedKg(last.kg-step):last.kg;
  return {kg,source:last,origin:'Ultimo avvicinamento',direction:'hold',reason:'Riferimento dello stesso avvicinamento; non aumentare automaticamente.',targetReps,targetRir,historyDate:hist[0].session.date,trend:null};
 }
 const fallback=sameKindRows(hist[0],'work').filter(isDone).at(-1);
 const historical=last??fallback??null;
 const prev=e.sets.slice(0,e.sets.indexOf(x)).filter(a=>a.kind==='work'&&isDone(a)).at(-1)??null;
 let result=null,trend=null;
 // Compare the same set ordinal, not an arbitrary best set or a different machine.
 if(last&&prior){
  const improved=last.kg>=prior.kg&&last.reps>=prior.reps&&last.rir>=prior.rir&&(last.kg>prior.kg||last.reps>prior.reps||last.rir>prior.rir);
  trend={priorKg:prior.kg,lastKg:last.kg,priorReps:prior.reps,lastReps:last.reps,priorRir:prior.rir,lastRir:last.rir,
   priorDate:hist[1].session.date,lastDate:hist[0].session.date,
   label:improved?'Prestazione in miglioramento':last.kg===prior.kg&&last.reps===prior.reps&&last.rir===prior.rir?'Prestazione stabile':'Prestazioni da confrontare'};
 }
 if(historical){
  result={...loadAdvice(historical,targetReps,targetRir,step),source:historical,origin:last?'Ultima seduta · stessa serie':'Ultima seduta · serie disponibile',historyDate:hist[0].session.date};
  // Require two comparable sessions meeting the target and extra reserve before increasing.
  const comparable=last&&prior&&prior.reps>=targetReps&&last.reps>=targetReps&&prior.rir>=targetRir&&last.rir>=targetRir+1&&last.kg>=prior.kg;
  if(result.direction==='hold'&&comparable&&last.kg>0){
   if(step<=last.kg*0.10+1e-8){
    result.kg=roundedKg(last.kg+step);result.direction='increase';result.reason='Due sedute in target e margine di RIR: valuta un piccolo aumento.';
   }else result.reason='Margine presente, ma l’incremento disponibile è elevato: mantieni o modifica il passo.';
  }else if(result.direction==='hold'&&!last)result.reason='Serie di riferimento diversa: mantieni un carico prudente.';
 }else if(prev){
  result={...loadAdvice(prev,targetReps,targetRir,step),source:prev,origin:'Serie precedente di oggi',historyDate:null};
 }else if(isNum(x.targetKg)){
  result={kg:x.targetKg,source:null,origin:'Piano iniziale',direction:'plan',reason:'Nessuno storico utilizzabile per questo esercizio.',historyDate:null};
 }else return null;
 // Today's real performance can only limit the historical progression, never compound it.
 if(prev&&historical){
  const today=loadAdvice(prev,targetReps,targetRir,step);
  const cap=today.direction==='reduce'?today.kg:roundedKg(prev.kg+step);
  if(result.kg>cap){
   result={...result,kg:cap,direction:today.direction==='reduce'?'reduce':'hold',reason:today.direction==='reduce'?'Prestazione di oggi sotto il target: riduci rispetto al piano.':'Limita l’aumento a un solo incremento rispetto alla serie di oggi.'};
  }
  // With inadequate reserve in the current set, don't recommend an increase even if the historical trend is good.
  if(result.direction==='increase'&&(prev.reps<targetReps||prev.rir<targetRir+1)){
   result.kg=Math.min(result.kg,prev.kg);
   result.direction='hold';result.reason='Oggi il margine è limitato: consolida prima di aumentare.';
  }
 }
 return {...result,kg:roundedKg(result.kg),today:prev&&historical?prev:null,targetReps,targetRir,trend,step};
}
function progress(history,group='all',days=0,now=new Date()){
 let cutoff=new Date(now.getFullYear(),now.getMonth(),now.getDate()-(days?days-1:0));let min=days?localDate(cutoff):'0000-00-00';
 let sessions=history.filter(s=>s.date>=min&&s.date<=localDate(now)).sort((a,b)=>a.date.localeCompare(b.date)||(a.finishedAt||0)-(b.finishedAt||0));
 let groups=new Map(),exercises=new Map(),weekly=new Map(),sessionCount=0,totalSets=0,totalVolume=0;
 for(let s of sessions){let used=false;
 for(let e of s.exercises){
 let sets=workSets(e);if(!sets.length||group!=='all'&&e.group!==group)continue;
 used=true;let v=volume(e);totalSets+=sets.length;totalVolume+=v;groups.set(e.group,(groups.get(e.group)||0)+sets.length);
 let key=normalize(e.name),entry=exercises.get(key)||{key,name:e.name,group:e.group,sets:0,volume:0,pr:null,points:[],sessions:[]};
 entry.sets+=sets.length;entry.volume+=v;
 for(let x of sets)if(x.kg>0&&(!entry.pr||x.kg>entry.pr.kg||x.kg===entry.pr.kg&&x.reps>entry.pr.reps))entry.pr={kg:x.kg,reps:x.reps,rir:x.rir,date:s.date};
 let best=sets.reduce((a,b)=>b.kg>a.kg||b.kg===a.kg&&b.reps>a.reps?b:a);
 let point=entry.points.find(p=>p.id===s.id);
 if(point){if(best.kg>point.kg||best.kg===point.kg&&best.reps>point.reps){point.kg=best.kg;point.reps=best.reps;point.rir=best.rir;}point.volume+=v;point.sets+=sets.length;}
 else entry.points.push({id:s.id,date:s.date,kg:best.kg,reps:best.reps,rir:best.rir,volume:v,sets:sets.length});
 entry.sessions.push({id:s.id,date:s.date,sets:clone(sets)});exercises.set(key,entry);
 }
 if(used){sessionCount++;let d=new Date(s.date+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));let week=localDate(d);weekly.set(week,(weekly.get(week)||0)+1);}
 }
 return {sessionCount,totalSets,totalVolume,groups:[...groups].map(([group,sets])=>({group,sets})).sort((a,b)=>b.sets-a.sets),exercises:[...exercises.values()].sort((a,b)=>a.name.localeCompare(b.name,'it')),weekly:[...weekly].map(([date,count])=>({date,count}))};
}
function report(s){
 let rows=['Salva questo allenamento nel mio storico con i seguenti dati effettivi:',titleFor(s)+' — '+s.date,'Gruppi: '+(groupsFor(s).map(x=>x.group).join(', ')||'non classificati'),'Serie allenanti: '+workingCount(s)+' · Serie effettive incl. riscaldamento: '+doneCount(s)];
 for(let e of s.exercises){if(!e.sets.some(isDone))continue;rows.push('\n'+e.name+' ('+e.group+')');e.sets.forEach((x,i)=>rows.push('S'+(i+1)+(x.kind==='warmup'?' [Avvicinamento]':'')+': '+(isDone(x)?`${x.kg} kg × ${x.reps}${x.partialReps?` + ${x.partialReps} parziale`:''} | RIR ${x.rir===''?'non rilevato':x.rir} | Recupero indicato ${x.rest}s${x.actual!=null?' | Recupero misurato '+x.actual+'s':''}`:x.status==='skip'?'Non eseguita':'Non confermata')));if(e.note)rows.push('Note: '+e.note);}
 if(s.note)rows.push('\nNote sessione: '+s.note);return rows.join('\n');
}
return {categories,library,normalize,clone,localDate,uid,classify,lookup,emptySet,newExercise,newSession,chestPreset,refreshChestDraft,refreshDeadStopPlan,parseSmithEntry,smithExercise,smithConflicts,applySmithEntry,parseBenchEntry,mainBench,benchConflicts,applyBenchEntry,parseSessionPatch,applySessionPatch,patchCandidates,mergePatchTarget,doneCount,totalCount,workingCount,workSets,isDone,groupsFor,titleFor,validSession,validDb,freshDb,migrate,migrateSession,finalize,repeat,suggestion,progress,report,hasData,latest};
})();
