let sections = new Map();
export function loadGuide(markdown) {
  const chunks=markdown.split(/^### Exercise (\d+)\s*$/m);
  const entries=new Map();
  for(let i=1;i<chunks.length;i+=2){
    const id=Number(chunks[i]);
    const text=chunks[i+1].split(/^# Final revision/m)[0];
    const blocks=[...text.matchAll(/<details>\s*<summary>(.*?)<\/summary>([\s\S]*?)<\/details>/g)];
    const question=blocks.find(([,label])=>label.startsWith('Original iCode question'));
    const key=blocks.find(([,label])=>label.includes('official Key'));
    const starter=blocks.find(([,label])=>/starter|editor files/i.test(label));
    if(question)entries.set(id,{question:question[2].trim(),key:key?.[2].trim(),starter:starter?.[2].trim(),starterLabel:starter?.[1]});
  }
  if(!entries.size)throw Error('No exercise sections were found. Select CS212_COMPLETE_STUDY_GUIDE.md.');
  sections=entries;
  return entries.size;
}
export const guideExercise=id=>sections.get(id);
