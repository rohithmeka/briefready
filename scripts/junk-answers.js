// Random play. Junk answers must never settle a question or reach Ready, and real answers must always get there.
// Usage: npm run junk
import * as R from '../public/rules.js'; import {messages} from '../tests/messages.js'; import {mixed} from '../tests/mixed.js'; import {fresh} from '../tests/fresh.js';
R.clock.today=new Date(2027,0,1);
const junk=['hmm','lol','ok','we will see','maybe','soon','normal','same','good','both','like others','cheap','let us discuss','asap','something nice','my brother knows','yes please','???','👍','either is fine','later','as discussed'];
const good={features:'They message us on WhatsApp',page_list:'Home, menu and contact',deadline:'20 February 2027',done:'It is live and orders reach my phone',content:'I will write the text',budget:'₹15,000',look:'Our logo colours',domain:'We already have both',structure:'Separate pages',approval:'I approve, two rounds',care:'None'};
let ready=0,acc=0,play=0,stuck=0,max=0;
for(const m of [...messages,...mixed,...fresh]){const items=R.review(m.text,null).map(i=>i.firm&&i.firm==='in'&&!i.clash?{...i,label:'confirmed',side:i.firm}:i);
 for(let k=0;k<60;k++){play++;const answers={};for(let n=0;n<40;n++){const st=R.standing({text:m.text,type:'website',items,answers});if(st.ready){ready++;break}const q=st.questions[Math.random()*st.questions.length|0];if(!q)break;const a=junk[Math.random()*junk.length|0];if(!R.checkAnswer(q.key.split(':')[0],a,st.names)){answers[q.key]={kind:'client',text:a};acc++}}}
 const answers={};let n=0;for(;n<40;n++){const st=R.standing({text:m.text,type:'website',items,answers});if(st.ready)break;const q=st.questions[0];const a=q.pick.length?'Client chose: '+q.pick[0]:good[q.key.split(':')[0]];if(!q.pick.length&&R.checkAnswer(q.key.split(':')[0],a,st.names))console.log('REFUSED',q.key,a);answers[q.key]={kind:'client',text:a}}
 max=Math.max(max,n);if(n===40){stuck++;console.log('STUCK',m.text)}}
console.log({play,junkAccepted:acc,readyFromJunk:ready,stuck,mostQuestions:max});
