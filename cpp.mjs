const bodies = {
  construct:['capacity = maxSize;','length = 0;','elements = new int[capacity];'],
  destroy:['delete[] elements;'],
  empty:['return length == 0;'],
  full:['return length == capacity;'],
  size:['return length;'],
  capacity:['return capacity;'],
  display:['if (length == 0) {','    std::cout << "List is empty.\\n";','    return;','}','std::cout << "List elements: ";','for (int i = 0; i < length; ++i) {','    std::cout << elements[i] << " ";','}','std::cout << "\\n";'],
};
const block = string => string.trim().split('\n');
for(const key of ['minFirst','maxFirst','maxLast','swap']){
  const min=key==='minFirst', swap=key==='swap';
  bodies[key]=block(`
if (length < 2) return;
int ${swap?'low = 0, high':'selected'} = 0;
for (int i = 1; i < length; ++i) {
${swap?'    if (elements[i] < elements[low]) low = i;\n    if (elements[i] > elements[high]) high = i;':`    if (elements[i] ${min?'<':key==='maxLast'?'>=':'>'} elements[selected]) selected = i;`}
}
${swap?`const int saved = elements[low];
elements[low] = elements[high];
elements[high] = saved;`:`const int saved = elements[selected];
for (int i = selected; ${min?'i > 0':'i + 1 < length'}; ${min?'--i':'++i'}) {
    elements[i] = elements[i ${min?'-':'+'} 1];
}
elements[${min?'0':'length - 1'}] = saved;`}
`);
}
for(const key of ['palindrome','halves','increase','adjacent']){
  const mirror=['palindrome','halves'].includes(key);
  bodies[key]=block(`
const int n = list.size();
${key==='halves'?'long long leftSum = 0, rightSum = 0;\n':''}for (int i = 0; ${mirror?'i < n / 2':'i + 1 < n'}; ++i) {
    int left = 0, right = 0;
    list.retrieveAt(i, left);
    list.retrieveAt(${mirror?'n - 1 - i':'i + 1'}, right);
${{palindrome:'    if (left != right) return false;',halves:'    leftSum += left;\n    rightSum += right;',increase:'    if (left >= right) return false;',adjacent:'    if (left == right) return true;'}[key]}
}
return ${key==='halves'?'leftSum == rightSum':key==='adjacent'?'false':'true'};
`);
}
const arrayFilters={negatives:'item < 0',occurrences:'item == value',average:'item > mean'};
for(const [key,condition] of Object.entries(arrayFilters)){
  bodies[key]=block(`
${key==='average'?`if (list.isEmpty()) return;
long long total = 0;
for (int i = 0; i < list.size(); ++i) {
    int item = 0;
    list.retrieveAt(i, item);
    total += item;
}
const double mean = static_cast<double>(total) / list.size();
`:''}for (int i = 0; i < list.size();) {
    int item = 0;
    list.retrieveAt(i, item);
    if (${condition}) list.removeAt(i);
    else ++i;
}
`);
}
for(const key of ['unique','runs','nodeUnique']){
  const linked=key==='nodeUnique', size=linked?'length':'size';
  const read=(idx,varName)=>linked?`int ${varName} = list.retrieveAt(${idx});`:`int ${varName} = 0;
    list.retrieveAt(${idx}, ${varName});`;
  bodies[key]=block(`
for (int i = 0; i < list.${size}(); ++i) {
    ${read('i','retained')}
    for (int j = i + 1; j < list.${size}();) {
        ${read('j','candidate').replace('\n    ','\n        ')}
        if (candidate == retained) list.${linked?'deleteAt':'removeAt'}(j);
        else ${key==='runs'?'break':'++j'};
    }
}
`);
}
for(const [key,condition] of Object.entries({less:'item < value',evens:'item % 2 == 0',zeros:'item == 0',nodeNegative:'item < 0'})){
  bodies[key]=block(`
for (int i = 0; i < list.length();) {
    const int item = list.retrieveAt(i);
    if (${condition}) list.deleteAt(i);
    else ++i;
}
`);
}
for(const [key,condition] of Object.entries({countGreater:'value < current->data',countItem:'current->data == item',lastPosition:'current->data == item',sumOdd:'current->data % 2 != 0',sumEven:'current->data % 2 == 0'})){
  const pos=key==='lastPosition';
  bodies[key]=block(`
int answer = ${pos?'-1':'0'};
${pos?'int position = 0;\n':''}for (const Node* current = first; current != nullptr; current = current->next) {
    if (${condition}) ${pos?'answer = position':key.startsWith('sum')?'answer += current->data':'++answer'};
${pos?'    ++position;\n':''}}
return answer;
`);
}
for(const [key,condition] of Object.entries({divisible:'current->data % value == 0',greater:'current->data > value',range:'current->data >= low && current->data <= high',extract:'current->data >= minimum'})){
  bodies[key]=block(`
${{divisible:'if (value == 0) return;\n',range:'if (low > high) return;\n'}[key]||''}Node* current = first;
Node* previous = nullptr;
while (current != nullptr) {
    if (${condition}) {
        Node* victim = current;
        current = current->next;
        if (previous != nullptr) previous->next = current;
        else first = current;
        if (current == nullptr) last = previous;
${key==='extract'?'        selected = victim->data;\n':''}        delete victim;
        --count;
${key==='extract'?'        return true;\n':''}    } else {
        previous = current;
        current = current->next;
    }
}
${key==='extract'?'return false;':''}
`);
}
bodies.sortedUnique=block(`
Node* current = first;
while (current != nullptr && current->next != nullptr) {
    if (current->data == current->next->data) {
        Node* victim = current->next;
        current->next = victim->next;
        if (victim == last) last = current;
        delete victim;
        --count;
    } else {
        current = current->next;
    }
}`);
const cursors=(a,b)=>`const Node* left = ${a}.first;
const Node* right = ${b}.first;`;
for(const key of ['merge','common','intersection','fulfill']){
  const requests=key==='fulfill';
  bodies[key]=block(`
${cursors(...(requests?['available','requested']:['list1','list2']))}
${requests?'':'result.clearList();\n'}${key==='common'?'bool hasLast = false;\nint lastValue = 0;\n':''}while (left != nullptr && right != nullptr) {
${key==='merge'?`    if (left->data <= right->data) {
        result.insert(left->data);
        left = left->next;
    } else {
        result.insert(right->data);
        right = right->next;
    }`:`    if (left->data < right->data) left = left->next;
    else if (right->data < left->data) ${requests?'return false;':'right = right->next;'}
    else {
${key==='common'?`        if (!hasLast || left->data != lastValue) {
            lastValue = left->data;
            result.insert(lastValue);
            hasLast = true;
        }
`:requests?'':'        result.insert(left->data);\n'}        left = left->next;
        right = right->next;
    }`}
}
${key==='merge'?`for (; left != nullptr; left = left->next) result.insert(left->data);
for (; right != nullptr; right = right->next) result.insert(right->data);`:requests?'return right == nullptr;':''}
`);
}
bodies.split=block(`
lower.clearList();
upper.clearList();
for (const Node* current = source.first; current != nullptr; current = current->next) {
    if (current->data <= pivot) lower.insert(current->data);
    else upper.insert(current->data);
}`);
for(const key of ['insert','linkedInsert','double','stackNegative','swapEnds','bottom']){
  const linked=key==='linkedInsert', name=key==='swapEnds'?'s':'stack', empty=linked?'isEmpty':'isEmptyStack';
  const ends=key==='swapEnds', bottom=key==='bottom';
  bodies[key]=block(`
${{insert:`if (stack.isFullStack()) {
    std::cout << "Cannot insert at bottom. The stack is full.\\n";
    return;
}
`,swapEnds:`if (s.size() < 2) return;
const int originalTop = s.top();
s.pop();
`,bottom:'if (stack.isEmptyStack()) return;\n'}[key]||''}${linked?'LinkedStack pending;':`Stack pending(${name}.size());`}
while (${ends||bottom?`${name}.size() > 1`:`!${name}.${empty}()`}) {
    const int value = ${name}.top();
    ${name}.pop();
    ${key==='stackNegative'?'if (value >= 0) ':''}pending.push(${key==='double'?'value * 2':'value'});
}
${ends?`const int originalBottom = s.top();
s.pop();
s.push(originalTop);
`:bottom?'stack.pop();\n':key==='insert'||linked?'stack.push(item);\n':''}while (!pending.${empty}()) {
    ${name}.push(pending.top());
    pending.pop();
}
${ends?'s.push(originalBottom);':''}
`);
}
for(const key of ['equal','reverse','linkedReverse']){
  const linked=key==='linkedReverse', empty=linked?'isEmpty':'isEmptyStack';
  bodies[key]=block(`
if (stack1.size() != stack2.size()) return false;
${key==='equal'?'':`${linked?'LinkedStack reversed;':'Stack reversed(stack2.size());'}
while (!stack2.${empty}()) {
    reversed.push(stack2.top());
    stack2.pop();
}
`}while (!stack1.${empty}()) {
    if (stack1.top() != ${key==='equal'?'stack2':'reversed'}.top()) return false;
    stack1.pop();
    ${key==='equal'?'stack2':'reversed'}.pop();
}
return true;
`);
}
for(const key of ['parity','sorted']){
  const name=key==='parity'?'s':'stack';
  bodies[key]=block(`
if (${name}.isEmptyStack()) return true;
int previous = ${name}.top();
${name}.pop();
while (!${name}.isEmptyStack()) {
    const int current = ${name}.top();
    if (${key==='parity'?'(current % 2 == 0) == (previous % 2 == 0)':'current < previous'}) return false;
    previous = current;
    ${name}.pop();
}
return true;
`);
}
bodies.evenSum=block(`
long long firstSum = 0, secondSum = 0;
while (!stack1.isEmptyStack()) {
    if (stack1.top() % 2 == 0) firstSum += stack1.top();
    stack1.pop();
}
while (!stack2.isEmptyStack()) {
    if (stack2.top() % 2 == 0) secondSum += stack2.top();
    stack2.pop();
}
return firstSum == secondSum;
`);
export const cpp = l => [l.signature+' {',...bodies[l.key].map(line=>line?'    '+line:line),'}'].join('\n');
export const starter = l => l.signature+' {\n    // Implement this function.\n}\n';
export function complexity(l){
  const {pattern:p,key:k,lab}=l;
  if(p==='lifecycle') return 'O(1) for uninitialized int storage · O(capacity) owned allocation';
  if(p==='state') return 'O(1) time · O(1) auxiliary space';
  if(lab===5) return `${l.pair?'O(n + m)':'O(n)'} time · ${p==='transfer' || ['reverse','linkedReverse'].includes(k)?'O(n) temporary storage':'O(1) beyond the copies'}${p==='stackCompare'?' · by-value copies allocate storage too':''}`;
  if(k==='nodeUnique') return 'O(n³) worst case via indexed linked-list retrieval · O(1) auxiliary space';
  if(p==='filter' && lab<4) return 'O(n²) worst case · O(1) auxiliary space';
  if(k==='split' || p==='two' && k!=='fulfill') return 'O(n + m) traversal · up to quadratic sorted insertion plus clearing old outputs · O(1) auxiliary space excluding output nodes';
  return (p==='two'?'O(n + m)':'O(n)')+' time · O(1) auxiliary space';
}
const effects=[
  [/delete\[\]|delete victim/,'Release the allocation exactly once.','Omitting it leaks owned memory.'],
  [/new int/,'Allocate storage for capacity integers.','Without it, elements does not point to valid storage.'],
  [/--count/,'Maintain the number of linked nodes.','Length reports the old count if this update is missing.'],
  [/last =/,'Keep the tail connected to the final live node.','A stale tail can reference freed memory.'],
  [/first =|previous->next =|current->next =/,'Reconnect the chain across the victim.','Without relinking, traversal can follow a freed node or lose the suffix.'],
  [/current = current->next|left = left->next|right = right->next/,'Advance the indicated cursor.','The loop can revisit the same node forever if no cursor moves.'],
  [/removeAt|deleteAt/,'Remove the item at this index.','The next item may now occupy the same index.'],
  [/if \(/,'Guard the action using the current values or state.','Changing the condition can mishandle a boundary or execute it for the wrong values.'],
  [/for \(|while \(/,'Repeat while there are valid values to process.','An incorrect boundary can miss an item or read beyond valid storage.'],
  [/return/,'Send the result back to the caller or end this branch.','Removing it can change the outcome or run statements meant for another case.'],
  [/\.pop\(/,'Consume the current top.','The top would repeat or a transfer loop would fail to terminate.'],
  [/\.push\(/,'Record this value on the destination stack.','Omitting the push loses a value or changes the restored sequence.'],
  [/retrieveAt|\.top\(/,'Read the value through the public interface.','The next computation needs the value from this position.'],
  [/\+=|\+\+/,'Update the accumulator or index.','The result or traversal would miss this contribution.'],
  [/clearList/,'Remove old output nodes before writing a new result.','Old values would contaminate subsequent results.'],
  [/\.insert\(/,'Insert one value into an ordered output.','The result will miss that occurrence if this call is removed.'],
  [/else/,'Handle the case where the preceding condition fails.','Removing this path can skip a required update.'],
];
export function explain(line,index){
  if(index===0) return ['Match the course signature, including references and const.','A mismatched declaration can prevent the driver from linking.'];
  if(line.trim()==='}') return ['Close this scope.','Removing the brace makes the block structure invalid.'];
  return effects.find(e=>e[0].test(line))?.slice(1) || ['Store intermediate state for the next operation.','Changing this state changes what later lines read.'];
}
