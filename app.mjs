import {labs,days,lessons,groups} from './curriculum.mjs';
import {trace,traceLines,defaultInput,presets} from './trace.mjs';
import {cpp,starter,complexity,explain} from './cpp.mjs';
import {questions,bankFor,shuffle,show} from './exam.mjs';
import {loadGuide,guideExercise} from './local-guide.mjs';
import {interfaces} from './interfaces.mjs';
const $=id=>document.getElementById(id);
const root=$('main'), storeKey='cs212-mastery-v1';
const defaults={done:{},saved:{},attempts:{},answers:{},exams:[],sessions:{},recent:[],drafts:{},theme:'light',lang:'ar',last:''};
let state;
try{state={...defaults,...JSON.parse(localStorage.getItem(storeKey))};}catch{state={...defaults};}
const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify(state));}catch{}};
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=l=>'#lesson/'+l.id, week=l=>l.day<0?'Shared version':days[l.day]||'Linked Stack bonus';
const localDate=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const day=()=>localDate(new Date());
const percent=(a,b)=>b?Math.round(a*100/b):0;
const findLesson=id=>lessons.find(l=>l.id===id);
const lessonLink=l=>`<a class="lesson-link" href="${url(l)}"><strong>${esc(l.name)}()</strong> ${state.done[l.id]?'✓':''}<br><small>${week(l)} · ${esc(l.task)}</small></a>`;
const bar=n=>`<div class="bar" role="progressbar" aria-label="Completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}"><span style="width:${n}%"></span></div>`;
function topicStats(){
  const map={};
  Object.entries(state.answers).forEach(([id,{right,wrong}])=>{
    const l=findLesson(id);
    if(!l)return;
    const key=l.lab+'-'+l.topic;
    map[key]??={l,right:0,wrong:0};
    map[key].right+=right;map[key].wrong+=wrong;
  });
  return Object.values(map).sort((a,b)=>percent(a.right,a.right+a.wrong)-percent(b.right,b.right+b.wrong) || b.wrong-a.wrong);
}
function record(q,answer){
  const result=state.answers[q.l.id]??={right:0,wrong:0};
  const correct=q.answer===answer;
  result[correct?'right':'wrong']++;
  state.review??={};
  const prior=state.review[q.id];
  const interval=correct?Math.min((prior?.interval||0)*2+1,28):1;
  state.review[q.id]={interval,due:Date.now()+86400000*interval};
  save();
}
function dashboard(){
  const total=Object.keys(state.done).length, next=findLesson(state.last)||lessons[0];
  const weak=topicStats().filter(t=>t.wrong>0), recommended=weak[0]?.l || lessons.find(l=>!state.done[l.id]) || next;
  let streak=0,current=new Date();
  if(!state.sessions[localDate(current)])current.setDate(current.getDate()-1);
  while(state.sessions[localDate(current)]){streak++;current.setDate(current.getDate()-1);}
  const mins=Math.floor(Object.values(state.sessions).reduce((a,b)=>a+b,0)/60);
  root.innerHTML=`<section class="hero"><div><p class="eyebrow">Data Structures · C++</p><h1>CS212 Interactive<br>Lab Mastery</h1><p>Trace data structures, practice each lab variant, and prepare for the JUST practical exam.</p><div class="actions"><a class="primary" href="${url(next)}">${state.last?'Continue learning':'Start learning'} →</a><a href="#exam">Take a practice exam</a></div></div>
  <svg viewBox="0 0 220 165" role="img" aria-label="Three linked nodes connected in sequence"><path d="M48 38h98v49H73v48h104" fill="none" stroke="#c0b0ff" stroke-width="2" stroke-dasharray="5 7"/><g fill="#ffffff24" stroke="#f4ebff" stroke-width="1.4"><rect x="14" y="20" width="70" height="36" rx="9"/><rect x="104" y="69" width="70" height="36" rx="9"/><rect x="139" y="117" width="70" height="36" rx="9"/></g><g fill="white" text-anchor="middle" font-family="monospace" font-size="16"><text x="49" y="43">first</text><text x="139" y="92">next</text><text x="174" y="139">null</text></g></svg></section>
  <div class="stats">${[[percent(total,lessons.length)+'%','Overall completion'],[total+' / '+lessons.length,'Lessons completed'],[state.exams.at(-1)?.score===undefined?'—':state.exams.at(-1).score+'/100','Latest exam'],[streak+' d','Study streak']].map(([v,k])=>`<div class="card stat"><strong>${v}</strong><span>${k}</span></div>`).join('')}</div>
  <div class="grid"><section class="card"><h2>Lab progress</h2><div class="stack">${labs.map(([name],idx)=>{const list=lessons.filter(l=>l.lab===idx+1);const completed=list.filter(l=>state.done[l.id]).length;return `<a class="course-card" href="#lab/${idx+1}"><div class="row between"><strong>Lab ${idx+1} · ${name}</strong><small>${completed}/${list.length}</small></div>${bar(percent(completed,list.length))}</a>`;}).join('')}</div></section>
  <section class="card"><h2>Recommended next lesson</h2>${lessonLink(recommended)}<div class="actions"><a class="button-link" href="#revision">Weekly revision →</a></div><p class="muted">${mins} min studied · ${Object.values(state.attempts).reduce((a,b)=>a+b,0)} coding attempts</p><h3>Concept mastery</h3>${topicStats().slice(0,8).map(({l,right,wrong})=>`<p><small>Lab ${l.lab} · ${labs[l.lab-1][l.topic+1]}</small> · ${right}/${right+wrong}</p>`).join('')||'<p class="muted">Answer practice questions to see concept mastery.</p>'}</section>
  <section class="card"><h2>Recently studied</h2>${state.recent.slice(0,4).map(findLesson).filter(Boolean).map(lessonLink).join('')||'<p class="muted">Your recent functions will appear here.</p>'}</section>
  <section class="card"><h2>Bookmarks</h2>${lessons.filter(l=>state.saved[l.id]).map(lessonLink).join('')||'<p class="muted">Bookmark a function from its lesson.</p>'}</section></div>`;
}
let navMode='weekday';
function labView(number){
  const list=lessons.filter(l=>l.lab===number), [name,...topics]=labs[number-1];
  const sections=navMode==='weekday'?days.map((d,i)=>[d,list.filter(l=>l.day===i||l.day<0)]):topics.map((t,i)=>[t,list.filter(l=>l.topic===i)]);
  if(navMode==='weekday' && number===5) sections.push(['Linked Stack bonus',list.filter(l=>l.day===5)]);
  const notes=[
    ['Reserve storage with new[] and release it with delete[].','Constructors set invariants. A copying owning class needs independent storage.','Length counts active entries. Capacity counts available slots.','Loop over [0, length). Each index is used at most once.','A member can access private fields. A non-member uses public operations unless it is a friend. A reference aliases the caller’s object.'],
    ['Track an index and apply the tie rule consistently.','Store the moved value before opening a slot. A swap affects two positions.','Compare i and i + 1 for neighbors, or i and n − 1 − i for mirrored pairs.','After deletion recheck the same index, or scan backward when the predicate permits it.','Compute aggregates from the original list. A nested scan can preserve the first occurrence.'],
    ['first is the entrance, last marks the end, and nullptr terminates traversal.','Check current before reading current->data or following current->next.','Increment for a count. Add the data for a sum.','Record a match then keep scanning when the final position is needed.','Save the successor before delete. Repair first, last, and count whenever the boundary changes.'],
    ['Equal values live together, so deduplication only needs neighbors.','Reconnect the predecessor and cache the next pointer before freeing a node.','Read the bounds carefully. An inclusive interval includes both endpoints.','Move the cursor with the smaller value when seeking a match. Consume both on equality.','Merging keeps all values. Intersection matches values. Split sends each input value to exactly one output.'],
    ['Last in, first out. Guard top and pop against underflow, and fixed-array push against overflow.','A transfer reverses the pop order. A second transfer restores it.','Transform or filter when pushing to a temporary stack.','Expose the last original item by temporarily parking the others.','Copies allow destructive inspection without changing the caller’s stack.'],
  ][number-1];
  root.innerHTML=`<div class="section-head"><p class="eyebrow">Lab ${number}</p><h1>${name}</h1></div>
  <div class="card"><h2>Five learning patterns</h2>${topics.map((t,i)=>`<details><summary>${t}</summary><p>${notes[i]}</p></details>`).join('')}</div>
  <div class="actions section-head"><button id="by-day" aria-pressed="${navMode==='weekday'}">By weekday</button><button id="by-concept" aria-pressed="${navMode==='concept'}">By concept</button></div>
  <details class="card section-head"><summary>${esc(interfaces[number-1][0])} supplied interface</summary><p>${esc(interfaces[number-1][1])}</p>
  <table><thead><tr><th>Signature</th><th>Contract</th></tr></thead><tbody>${interfaces[number-1][2].map(([signature,purpose])=>`<tr><td><code>${esc(signature)}</code></td><td>${esc(purpose)}</td></tr>`).join('')}</tbody></table></details>
  <div class="grid">${sections.map(([label,items],i)=>`<section class="card"><h2>${label}</h2>${items.map(lessonLink).join('')||`<p>${notes[i]}</p>`}</section>`).join('')}</div>`;
  $('by-day').onclick=()=>{navMode='weekday';labView(number);};
  $('by-concept').onclick=()=>{navMode='concept';labView(number);};
}
const arrow='<svg class="arrow" viewBox="0 0 16 12" aria-hidden="true"><path d="M0 6h13m-4-4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const slot=(cell,i,cls='',caption='')=>`<div class="object ${cls} ${cell?'':'blank'}" ${cell?`data-cell="${cell.id}"`: ''}><span class="value">${cell?.v??'·'}</span><small>${caption||i}</small></div>`;
function diagram(l,f){
  const {lab}=l,{a,b,result,upper,pending,variables:v}=f;
  const selected=(i,j)=>i===j?'current':'';
  if(lab===5){
    const tower=(values,label,active,other)=>`<div><span class="object-label">${label}</span><div class="tower">${values.length?values.map((c,i)=>slot(c,i,selected(i,active)||other,(i===0?'bottom':'')+(i===values.length-1?(i===0?' / top':'top'):''))).join(''):slot(null,0,'','empty')}</div></div>`;
    return `<div class="stack-diagram">${tower(a,'Stack A',v.i,'')}${l.pair?tower(b,'Stack B',v.j,''):''}${l.pattern==='transfer'||['reverse','linkedReverse'].includes(l.key)?tower(pending,'Temporary',l.pattern==='stackCompare'?v.j:null,'aux'):''}</div>`;
  }
  if(lab<=2){
    const count=lab===1?f.capacity:a.length;
    return `<div class="objects">${Array.from({length:count},(_,i)=>slot(a[i],i,selected(i,v.i)||(i===v.j?'target':''))).join('')||'<small>No allocated slots</small>'}</div>`;
  }
  function chain(nodes,label,pointer,cls='',comparison=null){
    return `<div><span class="object-label">${label} · ${nodes.length} node${nodes.length===1?'':'s'}</span><div class="objects"><span class="pointer-label">first</span>${arrow}${nodes.map((c,i)=>slot(c,i,selected(i,pointer)||(i===comparison?'target':cls),'@'+c.id+(i===nodes.length-1?' · last':''))+arrow).join('')}<span class="pointer-label ${pointer===nodes.length?'chip':''}">nullptr</span></div></div>`;
  }
  return chain(a,'List A',v.i,'',l.pair?null:v.j)+(l.pair?chain(b,'List B',v.j,'target'):'')+(['merge','common','intersection','split'].includes(l.key)?chain(result,l.key==='split'?'Lower':'Result',null,'output'):'')+(l.key==='split'?chain(upper,'Upper',null,'output'):'');
}
const prompts={
 lifecycle:['Identify which object owns elements.','Assign capacity and length before using the array.','Pair the new[] allocation with delete[].'],
 state:['Identify the active length and reserved capacity.','Express the answer with one field or a comparison.','Remember that length == capacity is true for both zero.'],
 display:['Check the empty case first.','Use indices 0 through length − 1.','Separate values with spaces and print the required newline.'],
 extremes:['Start with a valid candidate index when the list is nonempty.','Choose strict comparison for first ties and inclusive comparison for last ties.','Keep the selected value in a temporary variable before overwriting slots.'],
 pairs:['Decide if the question concerns neighbors or mirrored indices.','Set the loop boundary so both reads remain valid.','Use an early answer on the decisive pair, or accumulate both halves.'],
 scan:['Start current at first and initialize the answer.','Decide if a matching node contributes a count, data, or position.','Always advance to current->next after processing.'],
 filter:['Identify the exact predicate and whether boundaries are included.','After removal, recheck the replacement element or maintain a predecessor.','Test adjacent victims, an empty input, and deleting every item.'],
 two:['Start one cursor on each input list.','Use sortedness to decide which cursor can move.','On equality, preserve the multiplicity requested by the problem.'],
 transfer:['Write the intended pop order on paper.','Use a temporary stack to expose the bottom or keep survivors.','Restore the stack by popping the temporary stack.'],
 stackCompare:['Decide whether to compare order, parity, or a sum.','Track the first pair or value that determines the answer.','Use copies for destructive inspection.'],
};
const alternatives={
 lifecycle:'Use RAII and std::unique_ptr<int[]> in general C++ code where course constraints allow it.',
 state:'Compute remaining capacity as capacity − length when you need the number of available slots.',
 display:'Send output to an ostream parameter in a reusable version so tests can capture it.',
 extremes:'The selected value can be moved through adjacent swaps. Direct assignment shifts one slot at a time with fewer writes.',
 pairs:'A stack can reverse one half for a palindrome test. Mirrored array access avoids auxiliary storage.',
 scan:'A recursive traversal follows the same next chain and consumes O(n) call stack in the worst case.',
 filter:'An array member can compact survivors with a write index. A linked-list member can unlink a known victim directly if it owns the necessary pointers.',
 two:'Searching from the start of the second list for each item repeats work. Tail-appending to an ordered output avoids repeated sorted insertion scans.',
 transfer:'A member with direct access to array storage can address the bottom by index. A public-API implementation exposes it through transfers.',
 stackCompare:'Compare shallow reading indices for arrays with public random access. The stack interface instead exposes values one at a time.',
};
let playing=null,examTimer=null,editor=null,activeViz=null,lessonInput=null,lessonInputId=null;
function halt(){clearInterval(playing);playing=null;}
const courseCaveats={
  lastPosition:'An opening line calls this countOccurrences. The header, examples, and Key use findLastPosition.',
  fulfill:'The displayed published friend declaration is missing its closing parenthesis and semicolon. Complete it with ); after the requested parameter.',
  intersection:'The prompt uses “combined elements” in one place. The sample and Key implement multiset intersection.',
  nodeUnique:'The published Key advances after deletion, so [2, 2, 2] can leave [2, 2]. The teaching implementation holds j until the replacement value is examined.',
};
function courseMaterial(l){
  const data=guideExercise(l.exercise);
  const read=(label,body)=>body?`<details><summary>${esc(label)}</summary><pre class="codebox">${esc(body)}</pre></details>`:'';
  return `<section class="card"><h2>Course reference</h2>
  ${data?read('Original question and sample runs',data.question)+read(data.starterLabel,data.starter)+read('Published iCode Key',data.key):'<p class="muted">Open your copy of the study guide to view the original question, sample runs, captured editor files, and any published Key for this exercise. The file stays in your browser.</p>'}
  ${data && !data.key?'<p>No published Key is recorded for this exercise.</p>':''}
  <label for="guide-file">Open study guide (.md)</label> <input id="guide-file" type="file" accept=".md,text/markdown,text/plain"><p id="guide-error" role="alert"></p></section>`;
}
function lessonView(l){
  state.last=l.id;state.recent=[l.id,...state.recent.filter(id=>id!==l.id)].slice(0,12);save();
  const parameter={occurrences:'value',less:'value',countGreater:'value',lastPosition:'item',countItem:'item',extract:'minimum',divisible:'divisor',greater:'value',range:'low',split:'pivot',insert:'item',linkedInsert:'item'}[l.key];
  const input=lessonInputId===l.id?lessonInput:defaultInput(l);
  const cap=l.lab===1||l.lab===5 && l.exercise!==173;
  const sourceNote=courseCaveats[l.key]||(l.lab===5?'The guide labels this exercise’s answer as inferred.':'The guide records an iCode Key for this exercise. The implementation below was independently written.');
  root.innerHTML=`<div class="row between"><span class="eyebrow">Lab ${l.lab} · ${week(l)} · Exercise ${l.exercise}</span><button id="bookmark" aria-pressed="${!!state.saved[l.id]}">${state.saved[l.id]?'★ Bookmarked':'☆ Bookmark'}</button></div>
  <h1>${esc(l.name)}()</h1><div class="lesson-intro stack"><div class="card"><code>${esc(l.signature)}</code><h2 style="margin-top:10px">Exercise summary</h2><p>${l.task}</p>${state.lang==='ar'?`<p class="arabic" lang="ar-JO" dir="rtl">${l.arabic}</p>`:''}<p class="muted">${sourceNote} <a href="https://just.icodelearn.com/Home/Exercise/${l.exercise}" target="_blank" rel="noopener"><u>Open iCode exercise ↗</u></a></p></div></div>
  <div class="stack"><section class="card"><div class="row between"><h2>Algorithm visualizer</h2><span class="chip">Interactive trace</span></div>
  <p class="muted">${l.lab===5?'Enter stack values from bottom to top.':l.lab===4?'Ordered-list inputs are sorted when the trace starts.':'Enter integers separated by commas or spaces.'}</p>
  <form id="input-form"><div class="controls">
  <label>${l.pair?'Input A':'Input values'}<input id="values-a" value="${input.a.join(', ')}" aria-label="Input A"></label>
  ${l.pair?`<label>Input B<input id="values-b" value="${input.b.join(', ')}"></label>`:''}
  ${parameter?`<label>${parameter}<input id="argument" type="number" value="${input.x}" required></label>`:''}
  ${l.key==='range'?`<label>high<input id="argument-y" type="number" value="${input.y}" required></label>`:''}
  ${cap?`<label>Capacity<input id="capacity" type="number" min="0" max="24" value="${input.capacity}" required></label>`:''}
  <label>Edge cases<select id="presets"><option value="">Choose a case</option>${presets.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select></label></div>
  <div class="row"><button class="primary" type="submit">Load input</button><button id="random" type="button">Random example</button><span class="muted" id="input-error" role="alert"></span></div></form>
  <div class="viz-grid"><div id="diagram" class="diagram"></div><ol id="trace-code" class="trace-code" aria-label="Trace program"></ol></div>
  <div class="playback"><button id="restart" aria-label="Restart trace">↺</button><button id="previous" aria-label="Previous step">←</button><button id="play">Play</button><button id="next-step" aria-label="Next step">→</button><div class="timeline"><input type="range" id="timeline" min="0" value="0" aria-label="Trace timeline"></div><label><small>Speed </small><select id="speed"><option value="1050">0.6×</option><option value="680" selected>1×</option><option value="320">2×</option><option value="160">4×</option></select></label></div>
  <div class="frame-details"><strong id="step-n"></strong><div id="explanation" aria-live="polite"></div><div id="variables" class="meta"></div></div>
  <div class="legend" aria-label="Diagram legend"><span style="background:var(--blue-bg);color:var(--blue)">Current</span><span style="background:var(--orange-bg);color:var(--orange)">Comparison</span><span style="background:var(--green-bg);color:var(--green)">Result</span><span style="background:var(--soft);color:var(--accent)">Temporary</span></div></section>
  ${courseMaterial(l)}
  <section class="card"><h2>Discover the algorithm</h2><ol>${prompts[l.pattern].map(t=>`<li>${t}</li>`).join('')}</ol><p><strong>Alternative approach</strong> · ${alternatives[l.pattern]}</p><p><strong>Complexity</strong> · ${complexity(l)}</p>
  <details><summary>Teaching solution and line-by-line walkthrough</summary><pre class="codebox" dir="ltr">${esc(cpp(l))}</pre><ol class="line-notes">${cpp(l).split('\n').map((line,i)=>line.trim()?`<li><code>${i+1} · ${esc(line.trim())}</code><small>${explain(line,i).join(' ')}</small></li>`:'').join('')}</ol></details>
  <details><summary>Boundary checks and common mistakes</summary><p>${prompts[l.pattern].at(-1)} Start by running the empty and singleton inputs. Then test repetitions and signed values.</p></details></section>
  <section class="card"><div class="row between"><h2>C++ practice editor</h2><span class="chip">Reference simulation</span></div><p><strong>Your task</strong> · ${esc(l.task)} Use the signature above and test the empty, singleton, and duplicate inputs that apply.</p><p class="muted">Write the function in C++. The reference simulation uses the selected lesson and test input. Edited C++ is not executed here.</p>
  <div class="editor-shell" id="editor-shell"><textarea aria-label="C++ practice code" spellcheck="false" id="code"></textarea></div><div class="actions"><button id="reference" class="primary">Run reference simulation</button><button id="hint">Show next hint</button><button id="solution">Reveal solution</button><button id="reset-code">Reset starter</button><button id="copy-code">Copy code</button><button id="fullscreen">Full screen</button></div>
  <div id="code-feedback" class="frame-details" aria-live="polite"></div></section>
  <section class="card"><h2>Mastery check</h2><div id="lesson-check"></div><div class="actions"><button class="primary" id="complete">${state.done[l.id]?'✓ Lesson completed':'Mark lesson complete'}</button><a class="button-link" href="#lab/${l.lab}">Back to Lab ${l.lab}</a></div></section></div>`;
  $('bookmark').onclick=()=>{if(state.saved[l.id])delete state.saved[l.id];else state.saved[l.id]=true;save();$('bookmark').textContent=state.saved[l.id]?'★ Bookmarked':'☆ Bookmark';$('bookmark').setAttribute('aria-pressed',!!state.saved[l.id]);};
  $('complete').onclick=()=>{state.done[l.id]=true;save();$('complete').textContent='✓ Lesson completed';};
  $('guide-file').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    try{loadGuide(await file.text());navigate();$('guide-file').focus();}
    catch(error){$('guide-error').textContent=error.message;}
  };
  bindTrace(l,input);
  bindEditor(l);
  const question=bankFor(l)[2];
  showQuestion($('lesson-check'),question,answer=>{record(question,answer);return true;});
}
function bindTrace(l,initial){
  let frames=[],index=0;
  function draw(){
    const f=frames[index];
    const viewport=$('diagram');
    const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    const before=animate?new Map([...viewport.querySelectorAll('[data-cell]')].map(el=>[el.dataset.cell,el.getBoundingClientRect()])):null;
    viewport.innerHTML=diagram(l,f)+(f.deleted?`<span class="deleted">Removed ${f.deleted.v}</span>`:'');
    if(before){
      for(const el of viewport.querySelectorAll('[data-cell]')){
        const old=before.get(el.dataset.cell);
        if(!old)continue;
        const next=el.getBoundingClientRect();
        const dx=old.left-next.left,dy=old.top-next.top;
        if(dx||dy)el.animate([{transform:`translate(${dx}px, ${dy}px)`},{transform:'translate(0, 0)'}],{duration:170,easing:'ease-out'});
      }
    }
    $('trace-code').innerHTML=traceLines(l).map((line,i)=>`<li class="${i===f.line?'active':''}" ${i===f.line?'aria-current="step"':''}>${i+1}. ${esc(line)}</li>`).join('');
    $('step-n').textContent=`Step ${index+1} of ${frames.length} · ${f.operations} operations · ${f.comparisons} comparisons`;
    $('explanation').textContent=f.message+(f.answer===undefined?'':' Output: '+show(f.answer))+(f.note?' '+f.note:'');
    $('variables').innerHTML=Object.entries(f.variables).filter(([,v])=>v!=null).map(([k,v])=>`<span>${k} = ${esc(v)}</span>`).join('');
    $('timeline').value=index;$('previous').disabled=index===0;$('next-step').disabled=index===frames.length-1;
    $('play').textContent=playing?'Pause':'Play';
  }
  const change=i=>{index=i;draw();};
  const pause=()=>{halt();draw();};
  function play(){
    if(playing){pause();return;}
    if(index===frames.length-1)index=0;
    playing=setInterval(()=>{if(index>=frames.length-1){pause();return;}change(index+1);},Number($('speed').value));
    draw();
  }
  function rebuild(input){
    halt();frames=trace(l,input);index=0;$('timeline').max=frames.length-1;
    lessonInput=input;lessonInputId=l.id;
    activeViz={input,frames,read};draw();
  }
  const parse=value=>{
    const raw=value.trim();
    if(!raw)return [];
    const entries=raw.split(/[\s,]+/);
    if(entries.length>24||entries.some(x=>!/^[-+]?\d+$/.test(x)||Math.abs(Number(x))>1000000))throw Error('Enter up to 24 integers from −1,000,000 to 1,000,000.');
    return entries.map(Number);
  };
  function read(){
    $('input-error').textContent='';
    try{
      const a=parse($('values-a').value),b=parse($('values-b')?.value||'');
      const x=Number($('argument')?.value??initial.x),y=Number($('argument-y')?.value??initial.y);
      const capacity=Number($('capacity')?.value??Math.max(a.length,initial.capacity));
      if([x,y].some(n=>!Number.isSafeInteger(n)||Math.abs(n)>1000000))throw Error('Use integer arguments within ±1,000,000.');
      if(!Number.isInteger(capacity)||capacity<0||capacity>24)throw Error('Capacity must be between 0 and 24.');
      if(!['construct','destroy'].includes(l.key)&&capacity<a.length)throw Error('Capacity must be at least the number of input values.');
      rebuild({a,b,x,y,capacity});
      return true;
    }catch(e){$('input-error').textContent=e.message;return false;}
  }
  const setValues=(a,b)=>{
    $('values-a').value=a.join(', ');
    if($('values-b'))$('values-b').value=b.join(', ');
    if($('capacity'))$('capacity').value=Math.max(a.length,Number($('capacity').value));
    read();
  };
  $('input-form').onsubmit=e=>{e.preventDefault();read();};
  $('presets').onchange=e=>{if(e.target.value!==''){const [,a,b]=presets[Number(e.target.value)];setValues(a,b);}};
  $('random').onclick=()=>{const make=()=>Array.from({length:2+Math.floor(Math.random()*7)},()=>Math.floor(Math.random()*13)-6);setValues(make(),make());};
  $('play').onclick=play;$('restart').onclick=()=>{halt();change(0);};$('previous').onclick=()=>{halt();change(Math.max(0,index-1));};
  $('next-step').onclick=()=>{halt();change(Math.min(frames.length-1,index+1));};
  $('timeline').oninput=e=>{halt();change(Number(e.target.value));};
  $('speed').onchange=()=>{if(playing){halt();play();}};
  rebuild(initial);
}
function bindEditor(l){
  const textarea=$('code'), feedback=$('code-feedback');
  textarea.value=state.drafts[l.id]??starter(l);
  editor=window.CodeMirror?.fromTextArea(textarea,{
    mode:'text/x-c++src',lineNumbers:true,indentUnit:4,tabSize:4,lineWrapping:true,extraKeys:{'Ctrl-Enter':()=> $('reference').click(),'Cmd-Enter':()=> $('reference').click()},
  });
  if(editor){editor.getInputField().setAttribute('aria-label','C++ practice code');}
  const val=()=>editor?editor.getValue():textarea.value;
  const changed=()=>{state.drafts[l.id]=val();save();};
  if(editor)editor.on('change',changed);else textarea.oninput=changed;
  const set=value=>{if(editor)editor.setValue(value);else{textarea.value=value;changed();}};
  let hint=0;
  $('hint').onclick=()=>{feedback.innerHTML=`<p class="hint">${esc(prompts[l.pattern][Math.min(hint++,2)])}</p>`;};
  $('solution').onclick=()=>{set(cpp(l));feedback.textContent='Teaching solution loaded into the editor.';};
  $('reset-code').onclick=()=>{set(starter(l));hint=0;feedback.textContent='Starter restored.';};
  $('copy-code').onclick=async()=>{try{await navigator.clipboard.writeText(val());feedback.textContent='Code copied.';}catch{feedback.textContent='Clipboard access is unavailable. Select and copy the code from the editor.';}};
  $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('editor-shell').requestFullscreen();editor?.refresh();}catch{feedback.textContent='Full screen is unavailable in this browser.';}};
  $('reference').onclick=()=>{
    if(!activeViz.read())return;
    state.attempts[l.id]=(state.attempts[l.id]||0)+1;save();
    const outcome=activeViz.frames.at(-1);
    feedback.innerHTML=`<div class="feedback"><strong>Expected output / final state</strong><pre>${esc(show(outcome.answer))}</pre>${outcome.note?`<small>${esc(outcome.note)}</small>`:''}</div>`;
  };
}
function showQuestion(container,q,submitted,selected){
  container.innerHTML=`<div class="question"><div class="row"><span class="chip">${q.kind}</span><span class="chip">${q.difficulty}</span><small>Lab ${q.l.lab} · ${esc(q.l.name)}()</small></div><pre>${esc(q.prompt)}</pre>
  <form><fieldset style="border:0;padding:0;margin:0"><legend class="muted">Select one answer</legend><div class="options">${(q.order||shuffle(q.choices)).map((a,i)=>`<label><input required type="radio" name="answer" value="${i}" data-answer="${esc(a)}" ${selected===a?'checked':''}> ${esc(a)}</label>`).join('')}</div></fieldset><button class="primary">Check answer</button></form><div class="frame-details" data-feedback aria-live="polite"></div></div>`;
  const form=container.querySelector('form');
  form.onsubmit=e=>{
    e.preventDefault();
    const a=form.querySelector('input:checked')?.dataset.answer;
    if(a===undefined)return;
    if(submitted(a)){
      const right=a===q.answer;
      container.querySelector('[data-feedback]').innerHTML=`<p class="feedback ${right?'success':'error'}"><strong>${right?'Correct':'Review this answer'}</strong> · ${esc(q.why)}${right?'':' Expected: '+esc(q.answer)}</p>`;
      form.querySelector('fieldset').disabled=true;form.querySelector('button').disabled=true;
    }
  };
}
let exam=null, latestResults=null;
function examView(){
  clearInterval(examTimer);
  if(exam){renderExam();return;}
  root.innerHTML=`<div class="section-head"><h1>Exam practice</h1><p class="muted">${questions.length} questions across the five labs</p></div>
  <div class="grid"><section class="card"><h2>Build an exam</h2>
  <form id="exam-form"><div class="controls"><label>Mode<select name="mode"><option value="practice">Practice · immediate feedback</option><option value="exam">Exam · results at the end</option></select></label>
  <label>Lab<select name="lab"><option value="">All labs</option>${labs.map(([n],i)=>`<option value="${i+1}">Lab ${i+1} · ${n}</option>`).join('')}</select></label>
  <label>Weekday<select name="weekday"><option value="">All days</option>${days.map((d,i)=>`<option value="${i}">${d}</option>`).join('')}<option value="5">Linked Stack bonus</option></select></label>
  <label>Difficulty<select name="difficulty"><option value="">All difficulties</option><option>Foundations</option><option>Intermediate</option><option>Advanced</option></select></label>
  <label>Question count<input name="count" type="number" min="1" max="50" value="10" required></label><label>Time limit<select name="timer"><option value="0">Untimed</option><option value="5">5 minutes</option><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">60 minutes</option></select></label></div>
  <label><input type="checkbox" name="weak"> Prioritize weak concepts and due questions</label>
  <div class="actions"><button class="primary">Start session</button><span id="exam-error" role="alert"></span></div></form></section>
  <section class="card"><h2>Exam history</h2>${state.exams.length?`<table><thead><tr><th>Date</th><th>Mode</th><th>Score</th></tr></thead><tbody>${state.exams.slice(-10).reverse().map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.mode)}</td><td>${r.score}/100</td></tr>`).join('')}</tbody></table>`:'<p class="muted">Completed sessions appear here.</p>'}
  ${latestResults?'<div class="actions"><button id="previous-results">Review latest answers</button></div>':''}</section></div>`;
  if(latestResults)$('previous-results').onclick=()=>renderResults(latestResults);
  $('exam-form').onsubmit=e=>{
    e.preventDefault();
    const f=Object.fromEntries(new FormData(e.target));
    let list=questions.filter(q=>(!f.lab||q.l.lab===Number(f.lab))&&(!f.weekday||q.l.day<0||q.l.day===Number(f.weekday))&&(!f.difficulty||q.difficulty===f.difficulty));
    if(!list.length){$('exam-error').textContent='No questions match these filters.';return;}
    list=shuffle(list);
    if(f.weak){const priority=q=>(state.review?.[q.id]?.due<=Date.now()?100:0)+(state.answers[q.l.id]?.wrong||0);list.sort((a,b)=>priority(b)-priority(a));}
    startExam(list.slice(0,Number(f.count)),f.mode,Number(f.timer));
  };
}
function startExam(list,mode='practice',minutes=0){
  exam={list:list.map(q=>({...q,order:shuffle(q.choices)})),mode,deadline:minutes?Date.now()+minutes*60000:0,index:0,answers:{}};
  if(location.hash!=='#exam')location.hash='exam';else renderExam();
}
function renderExam(){
  clearInterval(examTimer);
  const {list,mode,index,answers,deadline}=exam,q=list[index];
  root.innerHTML=`<div class="section-head"><p class="eyebrow">${mode==='exam'?'Exam mode':'Practice mode'}</p><h1>Question ${index+1} of ${list.length}</h1><progress aria-label="Questions answered" max="${list.length}" value="${Object.keys(answers).length}"></progress><p id="exam-clock" class="muted"></p></div>
  <section class="card"><div id="exam-question"></div><div class="actions"><button id="exam-back" ${index===0?'disabled':''}>Previous</button><button id="exam-next" ${index===list.length-1?'disabled':''}>Next</button><button id="exam-finish">Finish and score</button></div></section>`;
  const target=$('exam-question');
  const feedback=(answer,recorded=false)=>{
    if(recorded && mode==='practice')return true;
    exam.answers[q.id]=answer;
    if(mode==='exam'){
      target.querySelector('[data-feedback]').textContent='Answer saved.';
      root.querySelector('progress').value=Object.keys(exam.answers).length;
      return false;
    }
    root.querySelector('progress').value=Object.keys(exam.answers).length;
    return true;
  };
  showQuestion(target,q,feedback,answers[q.id]);
  if(mode==='exam')target.querySelector('form button').textContent='Save answer';
  else if(answers[q.id]!==undefined)target.querySelector('form').requestSubmit();
  const saveSelection=()=>{
    const selected=target.querySelector('input:checked')?.dataset.answer;
    if(selected!==undefined)exam.answers[q.id]=selected;
  };
  $('exam-back').onclick=()=>{saveSelection();exam.index--;renderExam();};
  $('exam-next').onclick=()=>{saveSelection();exam.index++;renderExam();};
  $('exam-finish').onclick=()=>{saveSelection();finishExam();};
  if(deadline){
    const tick=()=>{
      const s=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      $('exam-clock').textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')} remaining`;
      if(!s){saveSelection();finishExam();}
    };
    examTimer=setInterval(tick,1000);tick();
  }
}
function finishExam(){
  clearInterval(examTimer);
  if(!exam)return;
  const {list,answers,mode}=exam;
  exam=null;
  const categories={};
  let correct=0;
  list.forEach(q=>{
    const result=answers[q.id]===q.answer;
    correct+=Number(result);
    if(answers[q.id]!==undefined)record(q,answers[q.id]);
    const label='Lab '+q.l.lab+' · '+labs[q.l.lab-1][q.l.topic+1];
    categories[label]??=[0,0];categories[label][0]+=Number(result);categories[label][1]++;
  });
  const score=percent(correct,list.length);
  state.exams.push({date:day(),mode,score});save();
  latestResults={list,answers,categories,score,correct};renderResults(latestResults);
}
function renderResults({list,answers,categories,score,correct}){
  root.innerHTML=`<div class="section-head"><p class="eyebrow">Exam results</p><h1>${score} / 100</h1><p>${correct} of ${list.length} answers correct</p></div>
  <div class="grid"><section class="card"><h2>Performance by concept</h2>${Object.entries(categories).map(([k,[a,b]])=>`<p>${esc(k)} · ${a}/${b}${bar(percent(a,b))}</p>`).join('')}</section>
  <section class="card"><h2>Answer review</h2>${list.map((q,i)=>`<details><summary>${answers[q.id]===q.answer?'✓':'×'} ${i+1}. ${esc(q.l.name)} · ${q.kind}</summary><pre>${esc(q.prompt)}</pre><p>Your answer · ${esc(answers[q.id]??'Unanswered')}<br>Correct answer · ${esc(q.answer)}</p><p>${esc(q.why)}</p></details>`).join('')}</section></div>
  <div class="actions"><button class="primary" id="new-exam">New session</button><a class="button-link" href="#revision">Review patterns</a></div>`;
  $('new-exam').onclick=examView;
}
const maps=[
  ['Compare opposite ends','Use i and n − 1 − i. Stop before the middle.','51-palindrome'],
  ['Preserve the first occurrence','Keep one value and scan later candidates. Recheck after removal.','95-nodeUnique'],
  ['Match a threshold','Use a strict comparison for “above” and an inclusive test for “at least”.','137-extract'],
  ['Build an intersection','Advance the smaller cursor. On equality, consume both.','138-intersection'],
  ['Preserve stack order','Transfer through temporary storage twice.','169-insert'],
  ['Change even to odd','Use remainder != 0 for odd values, including negative values.','94-sumOdd'],
  ['Change count to sum','Keep traversal and predicate. Replace ++answer with answer += data.','96-sumEven'],
  ['Change minimum to maximum','Reverse the comparison and the shift direction. Retain the required tie rule.','63-maxFirst'],
  ['Change sorted direction','For descending pops, reject a later value greater than the previous pop.','172-sorted'],
];
function revisionView(){
  const weak=topicStats().filter(t=>t.wrong>0);
  const due=questions.filter(q=>state.review?.[q.id]?.due<=Date.now());
  const cards=shuffle(lessons);let i=0,flip=false;
  root.innerHTML=`<div class="section-head"><h1>Revision center</h1><p class="muted">Practice the five patterns in each lab, review tough questions, and print signatures and templates.</p></div>
  <div class="grid"><section class="card"><h2>Weekly revision plan</h2>${labs.map(([name,...topics],lab)=>{const order=topics.map((t,i)=>[t,weak.find(w=>w.l.lab===lab+1&&w.l.topic===i)?.wrong||0]).sort((a,b)=>b[1]-a[1]);return `<details><summary>${days[lab]} · ${name}</summary><ol>${order.map(([t])=>`<li>${t}</li>`).join('')}</ol><a href="#lab/${lab+1}">Open lab →</a></details>`;}).join('')}
  <div class="actions"><button id="due" ${due.length?'':'disabled'}>Due questions (${due.length})</button><button id="mock" class="primary">25-question timed mock</button></div></section>
  <section class="card"><h2>Flashcards</h2><div id="flash"></div><div class="actions"><button id="flip" class="primary">Flip card</button><button id="next-flash">Next card</button></div></section>
  <section class="card"><h2>Algorithm pattern library</h2>${maps.map(([label,rule,id])=>`<details><summary>${label}</summary><p>${rule}</p><a href="#lesson/${id}">Trace worked example →</a></details>`).join('')}</section>
  <section class="card"><h2>Practical exam reference</h2><table><tr><th>Structure</th><th>Rules</th></tr>
  <tr><td>Array</td><td>Reserve capacity with new[]. Iterate over active length. Pair allocation with delete[]. Shifts cost linear time.</td></tr>
  <tr><td>Linked list</td><td>Test pointers for null. Preserve the successor before deleting. Keep first, last, and count consistent. An indexed lookup can take linear time.</td></tr>
  <tr><td>Stack</td><td>Check emptiness before top/pop. Check capacity before fixed-array push. Copy for nonmutating comparisons.</td></tr>
  <tr><td>Function signatures</td><td>Match const qualifiers and references. Friend functions are declared in the class and defined outside without a member qualifier.</td></tr>
  <tr><td>Complexity</td><td>Count how many times an operation runs and what it costs. Two monotonic cursors cost O(n + m). A temporary stack of n values uses O(n) space.</td></tr>
  <tr><td>Arithmetic</td><td>Convert before dividing to keep the fractional mean. Use % 2 != 0 for odd numbers and guard a divisor of zero.</td></tr></table></section>
  <section class="card"><h2>Course coverage</h2><table><thead><tr><th>Lab</th>${days.map(d=>`<th>${d.slice(0,3)}</th>`).join('')}</tr></thead><tbody>${labs.map((_,idx)=>`<tr><th>${idx+1}</th>${days.map((d,i)=>{const group=groups.find(([l,w])=>l===idx+1&&(w===i||w===-1));const first=lessons.find(l=>l.exercise===group[2]);return `<td><a href="${url(first)}">${group[2]}</a></td>`;}).join('')}</tr>`).join('')}</tbody></table>
  <p>Lab 1 exercise 6 is shared across the five weekdays. Lab 5 also includes <a href="#lesson/173-linkedInsert">exercise 173</a>.</p></section>
  <section class="card"><h2>How operation counts grow</h2><p class="muted">Compare representative operation counts for a query, one scan, and nested scans.</p>
  <label for="complexity-n">Input size <output id="complexity-size"></output></label><input id="complexity-n" type="range" min="1" max="100" value="10">
  <div id="complexity-bars" class="stack" aria-live="polite"></div></section>
  <section class="card"><h2>Signatures and templates</h2><div class="actions"><button id="print">Print revision sheets</button></div>
  ${labs.map(([n],idx)=>`<details class="print-template"><summary>Lab ${idx+1} · ${n}</summary>${lessons.filter(l=>l.lab===idx+1).map(l=>`<pre class="codebox">${esc(cpp(l))}</pre>`).join('')}</details>`).join('')}</section></div>`;
  const flash=()=>{const l=cards[i];$('flash').innerHTML=`<p class="muted">${i+1} of ${cards.length} · Lab ${l.lab}</p><p><code>${esc(l.signature)}</code></p><p>${flip?esc(l.task+' '+complexity(l)):'Recall its purpose, boundary cases, and complexity.'}</p>`;};flash();
  $('flip').onclick=()=>{flip=!flip;flash();};$('next-flash').onclick=()=>{i=(i+1)%cards.length;flip=false;flash();};
  $('due').onclick=()=>startExam(shuffle(due).slice(0,20));
  $('mock').onclick=()=>startExam(shuffle(labs.flatMap((_,i)=>shuffle(questions.filter(q=>q.l.lab===i+1)).slice(0,5))),'exam',30);
  const chart=()=>{
    const n=Number($('complexity-n').value);
    $('complexity-size').value=n;
    $('complexity-bars').innerHTML=[['Constant · O(1)',1],['Linear · O(n)',n],['Quadratic · O(n²)',n*n]].map(([title,value])=>`<div><small>${title} · ${value.toLocaleString()} operations</small><div class="bar"><span style="width:${100*value/(n*n)}%"></span></div></div>`).join('');
  };
  $('complexity-n').oninput=chart;chart();
  $('print').onclick=()=>{const opened=[...document.querySelectorAll('.print-template:not([open])')];opened.forEach(d=>d.open=true);window.print();opened.forEach(d=>d.open=false);};
}
function applyTheme(){
  document.documentElement.dataset.theme=state.theme;
  $('theme').setAttribute('aria-pressed',state.theme==='dark');
  $('language').textContent=state.lang==='ar'?'EN':'ع';
}
function navigate(){
  if(editor){editor.toTextArea();editor=null;}
  halt();clearInterval(examTimer);
  const [page,id]=location.hash.slice(1).split('/');
  const l=findLesson(id);
  const nav=[['dashboard','⌂','Dashboard'],['exam','✓','Exam practice'],['revision','↺','Revision center']];
  const link=([path,icon,label],current)=>`<a class="nav-item" href="#${path}" ${current?'aria-current="page"':''}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</a>`;
  $('nav').innerHTML=nav.map(item=>link(item,(page||'dashboard')===item[0])).join('')+'<p class="nav-caption">Course labs</p>'+labs.map(([name],idx)=>link(['lab/'+(idx+1),idx+1,name],page==='lab'&&Number(id)===idx+1||page==='lesson'&&l?.lab===idx+1)).join('');
  $('crumb').textContent=page==='lesson'&&l?`Lab ${l.lab} / ${week(l)} / ${l.name}()`:page==='lab'&&labs[id-1]?`Labs / ${labs[id-1][0]}`:nav.find(([p])=>p===page)?.[2]||'Dashboard';
  $('sidebar').classList.remove('open');$('menu').setAttribute('aria-expanded','false');
  if(page==='lesson'&&l)lessonView(l);
  else if(page==='lab'&&labs[id-1])labView(Number(id));
  else if(page==='exam')examView();
  else if(page==='revision')revisionView();
  else dashboard();
  window.scrollTo(0,0);
}
$('theme').onclick=()=>{state.theme=state.theme==='dark'?'light':'dark';applyTheme();save();};
$('language').onclick=()=>{state.lang=state.lang==='ar'?'en':'ar';applyTheme();save();if(location.hash.startsWith('#lesson/'))navigate();};
$('menu').onclick=()=>{
  if(matchMedia('(max-width:950px)').matches)$('menu').setAttribute('aria-expanded',$('sidebar').classList.toggle('open'));
  else $('menu').setAttribute('aria-expanded',!document.querySelector('.layout').classList.toggle('collapsed'));
};
const search=()=>{
  const query=$('search').value.toLowerCase().trim();
  const results=lessons.filter(l=>[l.signature,l.task,labs[l.lab-1].join(' '),week(l),l.exercise].some(v=>String(v).toLowerCase().includes(query))).slice(0,15);
  $('search-results').innerHTML=results.map(lessonLink).join('')||'<p>No matching functions.</p>';
};
$('search').oninput=search;
$('search-results').onclick=e=>{if(e.target.closest('a'))$('search-dialog').close();};
function openSearch(){if(!$('search-dialog').open){search();$('search-dialog').showModal();$('search').focus();}}
$('search-button').onclick=openSearch;
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();}});
window.addEventListener('hashchange',navigate);
setInterval(()=>{if(!document.hidden){const key=day();state.sessions[key]=(state.sessions[key]||0)+15;save();}},15000);
applyTheme();navigate();
