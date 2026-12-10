import {lessons} from './curriculum.mjs';
import {trace,defaultInput,presets} from './trace.mjs';
import {complexity,cpp} from './cpp.mjs';
const matrices = [
  [[],[],2,4,0], [[2],[2],2,2,1], [[4,4,1,4],[4,1,4],4,4,7],
  [[-3,0,7,-2,0],[0,-2,7,-3],0,3,8], [[1,2,8,2,1],[1,2,8,2,1],2,1,7],
  [[5,1,5,3],[3,5,1,5],3,5,7], [[-6,-3,0,3,6],[3,6],3,6,8],
];
export function show(value) {
  return Array.isArray(value)?JSON.stringify(value):String(value);
}
function choices(answer, alternatives){
  return [...new Set([answer,...alternatives])].slice(0,4);
}
export function bankFor(l){
  const traces=matrices.map(([a,b,x,y,capacity],i)=>{
    const input={a,b,x,y,capacity};
    const frames=trace(l,input), end=frames.at(-1);
    const result=i===3 && frames.length>3 ? 'inspection' : 'result';
    const inspect=frames.find(item=>item.comparisons===1);
    const askComparison=result==='inspection' && inspect && Number.isInteger(inspect.variables.i);
    const value=askComparison?inspect.variables.i:end.answer;
    const answer=show(value);
    const alternatives=typeof value==='boolean'?['true','false']:typeof value==='number'?[value+1,value-1,value+2].map(String):[show(a),show(b),show([...a].reverse()),'[]','No return value'];
    const stage=l.lab===5?'Stack values are bottom to top. ':l.lab===4?'Input values are sorted on insertion. ':'';
    const params=['range'].includes(l.key)?`; low = ${x}, high = ${y}`:['occurrences','less','lastPosition','countGreater','countItem','extract','divisible','greater','split','insert','linkedInsert'].includes(l.key)?`; argument = ${x}`:'';
    const prompt=`${stage}A = ${show(a)}${l.pair?`; B = ${show(b)}`:''}${params}${l.lab===1||l.key==='insert'?`; capacity = ${capacity}`:''}. ${askComparison?'Which zero-based index is active at the first comparison?':'What does the function return, print, or leave in its output structure?'}`;
    return {id:l.id+'-trace-'+i,l,prompt,answer,choices:choices(answer,alternatives),kind:askComparison?'Tracing':i<2?'Edge case':'Predict the output',difficulty:i<2?'Foundations':i<5?'Intermediate':'Advanced',
      why:askComparison?inspect.message:`${l.task} The resulting output is ${answer}.`,input};
  });
  const lines=cpp(l).split('\n');
  const line=Math.max(1,lines.findIndex((v,i)=>i>0 && /return |delete|push|insert|retrieveAt|new int/.test(v)));
  const answer=lines[line].trim();
  const altered=answer.replace('==','!=').replace('false','true').replace('>','<');
  const completion={id:l.id+'-line',l,prompt:`Complete the missing line in this implementation.\n${lines.map((v,i)=>i===line?'    /* missing line */':v).join('\n')}`,answer,
    choices:choices(answer,[altered,'return 0;','break;','continue;']),kind:'Missing line',difficulty:'Advanced',why:l.task};
  const cost=complexity(l);
  const analysis={id:l.id+'-cost',l,prompt:'What is the time and auxiliary storage cost of the teaching implementation?',answer:cost,
    choices:choices(cost,['O(log n) time · O(n²) auxiliary space','O(n!) time · O(1) auxiliary space','O(2ⁿ) time · O(log n) auxiliary space']),kind:'Complexity',difficulty:'Intermediate',why:cost};
  return [...traces,completion,analysis];
}
const scenarios=[
  ['6-construct','True / false','After reserving storage for five integers, length should be 5.','False',['True'],'Allocation changes capacity. No active element exists until insertion.'],
  ['6-destroy','Bug detection','Which statement releases memory obtained by elements = new int[capacity]?','delete[] elements;',['delete elements;','free(elements);','elements = nullptr;'],'Array new matches array delete. A null assignment alone leaks the allocation.'],
  ['51-minFirst','Bug correction','The selected minimum is updated with <=. Which change preserves the first minimum?','Use < in the update condition.',['Use >= in the update condition.','Stop after inspecting index 0.','Initialize the candidate to length.'],'Strict comparison leaves the earlier candidate in place when the values tie.'],
  ['66-average','Bug detection','For [1,2], what bug does int mean = total / length introduce?','The fractional part is lost.',['The sum includes capacity slots.','The list becomes reversed.','Both values compare equal to mean.'],'Compute the original mean with floating-point division, which produces 1.5 here.'],
  ['95-nodeUnique','Bug correction','After removing a duplicate from index j in a forward scan, what should happen next?','Keep j and inspect its replacement.',['Increase j immediately.','Restart at i + 2.','Set j to length.'],'The successor moves into index j. Advancing would skip it.'],
  ['92-less','Pointer tracing','Before freeing the head node, which pointer should you preserve?','The head’s next pointer.',['The head’s former address only.','The address of the count variable.','A reference to the victim’s data field.'],'The saved successor becomes first. If it is null, last must also be null.'],
  ['137-fulfill','True / false','One inventory item of value 4 satisfies two requests of value 4.','False',['True'],'Each successful equality consumes one node from each list.'],
  ['140-range','Pointer tracing','Remove [2,4] from 1 → 2 → 3 → 4 → 5. Where should the surviving node containing 1 point?','To the node containing 5.',['To the former node containing 2.','To nullptr.','To the final removed node containing 4.'],'Relink the predecessor directly to the first surviving successor.'],
  ['169-insert','Bug detection','On a full array stack, when should insertAtBottom check capacity?','Before transferring any items.',['After pushing the new bottom.','Only when the temporary stack is empty.','After reading the resulting top.'],'Return early with the required message to preserve every original value.'],
  ['170-parity','Bug correction','The code compares signed remainders directly. How should it classify −3 and 3?','Both are odd because each remainder is nonzero.',['One is even because its remainder is negative.','They alternate because their remainders differ.','Only positive values have parity.'],'Converting each value to the Boolean test value % 2 == 0 handles negative odd values correctly.'],
];
export const questions=lessons.flatMap(bankFor).concat(scenarios.map(([id,kind,prompt,answer,alternatives,why],i)=>({
  id:id+'-scenario-'+i,l:lessons.find(l=>l.id===id),kind,prompt,answer,choices:[answer,...alternatives],why,
  difficulty:kind==='True / false'?'Foundations':'Intermediate',
})));
export const shuffle=items=>{
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
};
