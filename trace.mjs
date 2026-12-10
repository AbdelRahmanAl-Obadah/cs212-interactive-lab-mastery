const programs = {
  lifecycle:['Read the capacity or existing allocation','Allocate or release storage','Finish'],
  state:['Read length and capacity','Evaluate the requested property','Return the result'],
  display:['Check whether length is zero','Visit the next active element','Print the result'],
  extremes:['Initialize candidate indices','Compare the next value with the candidates','Update candidate indices','Save selected value and shift or swap','Place the saved value and finish'],
  pairs:['Choose the next pair of indices','Compare the two values or update the sums','Return the result'],
  filter:['Initialize the scan and the threshold','Inspect the current value','Remove the current item or append a copy to its output','Advance to the next survivor','Return the final state'],
  scan:['Initialize current, position, and result','Read current->data','Update the answer for a matching value','current = current->next','Return the answer'],
  two:['Initialize the two cursors and empty result','Compare the current values','Consume input values and update the result','Process any remaining values or requests','Return the result'],
  transfer:['Check size and capacity','Pop from the main stack and update temporary storage','Handle the bottom or top value','Pop from temporary storage and restore the main stack','Return the final stack'],
  stackCompare:['Check input sizes when required','Inspect the next pop or pair of pops','Update sums or test the relationship','Return the result'],
};
export const traceLines = lesson => programs[lesson.pattern];
export const defaultInput = lesson => ({
  a:lesson.lab===4 ? [-3,0,2,2,5] : [4,-3,2,2,0,5], b:[0,2,2,6], x:2, y:4, capacity:8,
});
export const presets = [
  ['Empty',[],[]], ['Singleton',[2],[2]], ['All equal',[2,2,2],[2,2]],
  ['Signed values',[-3,0,-1,1,4],[4,-3]], ['Different lengths',[1,2,3],[2]],
];
const format = v => Array.isArray(v) ? '['+v.join(', ')+']' : String(v);
export function trace(lesson,{a:input,b:second,x,y,capacity}) {
  const {key,pattern,lab}=lesson;
  const cells = (values,prefix) => values.map((v,i)=>({v,id:prefix+i}));
  const normalize = values => lab===4 ? [...values].sort((x,y)=>x-y) : values;
  const a=cells(normalize(input),'a'), b=cells(normalize(second),'b'), pending=[], result=[], upper=[];
  const length=a.length, frames=[];
  let comparisons=0, answer, note='', variables={}, deleted=null;
  function frame(line,message,extra={},compare=false) {
    comparisons+=Number(compare);
    variables={...variables,...extra};
    frames.push({line,message,a:[...a],b:[...b],pending:[...pending],result:[...result],upper:[...upper], comparisons,
      operations:frames.length,variables,deleted,capacity,answer,note});
    deleted=null;
  }
  function finish(line,value,message='The function has finished.') {
    answer=value;
    frame(line,message);
  }
  const remove = i => { [deleted]=a.splice(i,1); };
  const values = list => list.map(cell=>cell.v);
  const requestedCapacity=capacity;
  if(key==='construct'){a.length=0;capacity=0;}
  frame(0,'Start with the input state.',{length:a.length,capacity});
  if(pattern==='lifecycle'){
    a.length=0;
    capacity=key==='destroy'?0:requestedCapacity;
    frame(1,key==='destroy'?'Release the array with delete[].':'Reserve the slots using new[] and initialize length to zero.', {length:0,capacity});
    finish(2,key==='destroy'?'Storage released':'Allocated '+capacity+' slots');
  }
  if(pattern==='state'){
    const output={full:length===capacity,empty:length===0,size:length,capacity}[key];
    frame(1,'Evaluate the property using the existing state.',{length,capacity},['full','empty'].includes(key));
    finish(2,output);
  }
  if(pattern==='display'){
    a.forEach(({v},i)=>frame(1,'Print the value in active slot '+i+'.',{i,value:v}));
    finish(2,length ? 'List elements: '+values(a).join(' ')+' ' : 'List is empty.');
  }
  if(pattern==='extremes'){
    let min=0,max=0;
    for(let i=1;i<length;i++){
      const seekMin=['minFirst','swap'].includes(key), seekMax=key!=='minFirst';
      if(seekMin){
        frame(1,'Compare with the current minimum.',{i,j:min,min,max},true);
        if(a[i].v<a[min].v){min=i;frame(2,'Record the first occurrence of the new minimum.',{min});}
      }
      if(seekMax){
        frame(1,'Compare with the current maximum.',{i,j:max,min,max},true);
        if(a[i].v>a[max].v || key==='maxLast' && a[i].v===a[max].v){max=i;frame(2,'Record the selected maximum index.',{max});}
      }
    }
    if(length){
      if(key==='swap'){
        [a[min],a[max]]=[a[max],a[min]];
        frame(3,'Exchange the values at the recorded indices.',{i:min,j:max});
      } else {
        const to=key==='minFirst'?0:length-1;
        let i=key==='minFirst'?min:max;
        const held=a[i];
        const direction=Math.sign(to-i);
        while(i!==to){
          const next=i+direction;
          a[i]=a[next]; a[next]=null;
          frame(3,'Shift the neighboring value into the open slot.',{i,j:next,held:held.v});
          i=next;
        }
        a[to]=held;
      }
    }
    finish(4,values(a));
  }
  if(pattern==='pairs'){
    let matched=key!=='adjacent', left=0,right=0;
    const mirrored=['palindrome','halves'].includes(key);
    for(let i=0;i<(mirrored?Math.floor(length/2):length-1);i++){
      const j=mirrored?length-1-i:i+1, u=a[i].v,v=a[j].v;
      frame(0,'Select indices '+i+' and '+j+'.',{i,j,u,v});
      if(key==='halves'){left+=u;right+=v;frame(1,'Add each value to its half.',{left,right});}
      else{
        frame(1,'Evaluate the relationship between the selected elements.',{},true);
        const stop=key==='increase'?u>=v:key==='palindrome'?u!==v:u===v;
        if(stop){matched=key==='adjacent';break;}
      }
    }
    finish(2,key==='halves'?left===right:matched);
  }
  if(pattern==='scan'){
    let accumulator=key==='lastPosition'?-1:0;
    for(let i=0;i<length;i++){
      const v=a[i].v;
      const matches={lastPosition:v===x,countItem:v===x,countGreater:v>x,sumOdd:v%2!==0,sumEven:v%2===0}[key];
      frame(1,'Read the value and test the condition.',{i,value:v,accumulator,target:x},true);
      if(matches){
        accumulator=key==='lastPosition'?i:key.startsWith('sum')?accumulator+v:accumulator+1;
        frame(2,'Update the answer with the matched value or position.',{accumulator});
      }
      frame(3,'Follow next to the '+(i+1===length?'null pointer.':'next node.'),{i:i+1});
    }
    finish(4,accumulator);
  }
  if(pattern==='filter'){
    let mean=0, extracted;
    if(key==='average' && length){
      a.forEach(({v},i)=>{mean+=v;frame(0,'Add the next value to the running sum.',{i,sum:mean});});
      mean/=length;
      frame(0,'Divide the original sum by the original length.',{mean});
    }
    if(key==='divisible' && !x) note='A zero divisor leaves the list unchanged.';
    if(key==='range' && x>y) note='An inverted range leaves the list unchanged.';
    for(let i=0; i<a.length && !note;){
      const v=a[i].v;
      frame(1,'Inspect the current '+(lab===2?'element.':'node.'),{i,value:v,target:x,high:y,j:null},true);
      if(['unique','nodeUnique','runs','sortedUnique'].includes(key)){
        for(let j=i+1;j<a.length;){
          const match=a[j].v===v;
          frame(1,'Compare with the retained value.',{j},true);
          if(match){remove(j);frame(2,'Delete the duplicate and recheck the same position.',{length:a.length});}
          else if(['runs','sortedUnique'].includes(key)) break;
          else j++;
        }
      } else if(key==='split'){
        (v<=x?result:upper).push(a[i]);
        frame(2,v<=x?'Append to lower.':'Append to upper.');
      } else {
        const matches={negatives:v<0,occurrences:v===x,average:v>mean,less:v<x,
          evens:v%2===0,zeros:v===0,nodeNegative:v<0,divisible:v%x===0,greater:v>x,
          range:v>=x&&v<=y,extract:v>=x}[key];
        if(matches){
          remove(i);
          frame(2,lab===2?'Delete the item. Later entries shift into the opening.':'Reconnect the links, free the node, and update the list state.',{length:a.length});
          if(key==='extract'){extracted=v;break;}
          continue;
        }
      }
      frame(3,'Advance past the retained value.',{i:++i,j:null});
    }
    finish(4,key==='split'?[values(result),values(upper)]:key==='extract'?(extracted===undefined?'false':`true, selected = ${extracted}; remaining = ${format(values(a))}`):values(a));
  }
  if(pattern==='two'){
    let i=0,j=0;
    while(i<a.length && j<b.length){
      const u=a[i].v,v=b[j].v;
      frame(1,'Compare the nodes at the two cursors.',{i,j,u,v},true);
      if(key==='merge') result.push(u<=v?a[i++]:b[j++]);
      else if(u<v) i++;
      else if(u>v){if(key==='fulfill') break; j++;}
      else {
        if(key==='intersection' || key==='common' && result.at(-1)?.v!==u) result.push(a[i]);
        i++;j++;
      }
      frame(2,'Advance the consumed cursors.',{i,j});
    }
    if(key==='merge'){
      for(;i<a.length;i++){result.push(a[i]);frame(3,'Append the remaining node from A.',{i,j});}
      for(;j<b.length;j++){result.push(b[j]);frame(3,'Append the remaining node from B.',{i,j});}
    }
    finish(4,key==='fulfill'?j===b.length:values(result));
  }
  if(pattern==='transfer'){
    if(key==='insert' && length===capacity) note='Cannot insert at bottom. The stack is full.';
    frame(0,note || 'Check the number of available values.',{length});
    if(!note && !(key==='swapEnds' && length<2)){
      const savedTop=key==='swapEnds'?a.pop():null;
      if(savedTop) frame(2,'Save the original top.',{savedTop:savedTop.v});
      const leaveBottom=['swapEnds','bottom'].includes(key);
      while(a.length>Number(leaveBottom)){
        const cell=a.pop();
        if(key==='stackNegative' && cell.v<0) deleted=cell;
        else pending.push(key==='double'?{...cell,v:cell.v*2}:cell);
        frame(1,deleted?'Discard the negative value.':'Move the top value into temporary storage.',{value:cell.v});
      }
      if(key==='bottom' && a.length){deleted=a.pop();frame(2,'Discard the exposed bottom value.');}
      let oldBottom=null;
      if(savedTop){
        oldBottom=a.pop();
        a.push(savedTop);
        frame(2,'Put the old top at the bottom.',{savedBottom:oldBottom.v});
      }
      if(key==='insert' || key==='linkedInsert'){
        a.push({id:'inserted',v:x});
        frame(2,'Push the new bottom value.',{value:x});
      }
      while(pending.length){
        const cell=pending.pop();
        a.push(cell);
        frame(3,'Push the next temporary value back.',{value:cell.v});
      }
      if(oldBottom){a.push(oldBottom);frame(3,'Push the original bottom as the new top.',{value:oldBottom.v});}
    }
    finish(4,values(a));
  }
  if(pattern==='stackCompare'){
    let valid=true, sumA=0,sumB=0;
    if(key==='evenSum'){
      for(let step=0;step<Math.max(a.length,b.length);step++){
        const i=a.length-1-step,j=b.length-1-step,u=a[i]?.v,v=b[j]?.v;
        frame(1,'Inspect the next available values.',{i,j});
        if(u%2===0)sumA+=u;
        if(v%2===0)sumB+=v;
        frame(2,'Add the even values to their respective sums.',{sumA,sumB},true);
      }
      valid=sumA===sumB;
    } else if(lesson.pair){
      valid=a.length===b.length;
      const reverse=key!=='equal';
      if(valid && reverse){
        while(b.length){
          pending.push(b.pop());
          frame(1,'Transfer the top of the second copy to reverse its order.',{value:pending.at(-1).v});
        }
      }
      const right=reverse?pending:b;
      while(valid && a.length){
        const i=a.length-1,j=right.length-1;
        frame(1,'Select the next pair of top values.',{i,j});
        valid=a[i].v===right[j].v;
        frame(2,valid?'The pair matches.':'The pair differs.',{},true);
        if(valid){a.pop();right.pop();}
      }
    } else {
      for(let i=length-1;valid && i>0;i--){
        const u=a[i].v,v=a[i-1].v;
        frame(1,'Compare successive pops from the copied stack.',{i,j:i-1,u,v});
        valid=key==='sorted'?u<=v:(u%2===0)!==(v%2===0);
        frame(2,valid?'The relationship holds.':'The relationship fails.',{},true);
      }
    }
    finish(3,valid);
  }
  return frames;
}
