// UI-only speech, not an AI service or a network request.
export const CHANG_BIRD_NAME='Chang•Bird (ช่างเบิร์ด)';
export const CHANG_BIRD_GREETINGS=Object.freeze([
  'สวัสดีครับ มาทำงานสกรีนกันเถอะ',
  'มีอะไรให้ผมช่วยไหม 🫡',
  'เฮงๆ รวยๆ นะคับ',
  'ยอดปังๆ 🥳'
]);

// Uniform selection among the other greetings; no consecutive repeats.
export function nextChangBirdGreeting(previous=-1,random=Math.random()){
  const choices=CHANG_BIRD_GREETINGS.map((_,i)=>i).filter(i=>i!==previous);
  const value=Number.isFinite(random)?Math.min(Math.max(random,0),1-Number.EPSILON):0;
  return choices[Math.floor(value*choices.length)];
}
