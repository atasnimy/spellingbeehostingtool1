import type {DB} from '../types';
import {gradeCatalog} from './wordCatalog';
import {getCatalogDetails} from './wordDetails';

export const seedDB=():DB=>{
 const users:any[]=[
 {userId:'u-admin',name:'Morgan Blake',email:'admin@spellingbee.test',password:'admin123',role:'admin',createdAt:'2026-01-01'},
 {userId:'u-judge',name:'Jordan Lee',email:'judge@spellingbee.test',password:'judge123',role:'judge',createdAt:'2026-01-01'},
 {userId:'u-teacher',name:'Taylor Rivera',email:'teacher@spellingbee.test',password:'teacher123',role:'teacher',createdAt:'2026-01-01'},
 {userId:'u-parent',name:'Casey Morgan',email:'parent@spellingbee.test',password:'parent123',role:'parent',createdAt:'2026-01-01'},
 ];
 const participants:any[]=['Ava Chen','Noah Williams','Mia Patel','Leo Martin','Zoe Davis','Eli Brooks','Lily Evans'].map((n,i)=>({participantId:`PT-${100+i+1}`,displayName:n,grade:['6','6','7','7','8','5','6'][i],status:'Active',userId:i<5?`u-s${i+1}`:undefined}));
 for(let i=0;i<5;i++) users.push({userId:`u-s${i+1}`,name:participants[i].displayName,email:`student${i+1}@spellingbee.test`,password:'student123',role:'student',linkedParticipantId:participants[i].participantId,createdAt:'2026-01-01'});
 const samples=[['calendar','6','Easy','A list of days or events','We marked the school trip on the calendar.'],['necessary','6','Medium','Needed or required','It is necessary to study every day.'],['accommodate','7','Hard','To provide room or adjustment','The library can accommodate several more readers.'],['perseverance','8','Hard','Continued effort despite difficulty','Perseverance helped the team improve.'],['separate','6','Medium','To divide or keep apart','Separate the blue cards from the red cards.'],['achievement','7','Medium','Something accomplished successfully','Winning the contest was a great achievement.'],['environment','7','Medium','The surroundings of a living thing','We protect the environment by recycling.'],['magnificent','8','Hard','Very impressive or beautiful','The sunset was magnificent.'],['extraordinary','9','Hard','Very unusual or remarkable','Her memory is extraordinary.'],['calendar','6','Easy','A list of days or events','We marked the school trip on the calendar.']];
 const base=['whisper','benevolent','courage','diligence','rhythm','ancient','curiosity','familiar','graceful','horizon','island','journey','knowledge','leisure','mystery','noble','observe','patient','quality','receive','sensible','treasure','unique','victory','wonder','youth','zephyr','dolphin','elegant','fortunate','generous','imagine','justice','kindness','laughter','library','melody','nature','opinion','pencil','question','respect','simple','table','unity','version','window','xylophone','yearn','zigzag'];
 const words:any[]=base.map((spelling,i)=>{const difficulty=(i%3===0?'Easy':i%3===1?'Medium':'Hard') as any;const grade=String(5+(i%5));return {wordId:`W-${i+1}`,spelling,gradeLevel:grade,difficulty,definition:`A grade-appropriate word used to build spelling skills: ${spelling}.`,exampleSentence:`The word ${spelling} appeared in the class lesson.`,pronunciationMetadata:'Standard English pronunciation',isPracticeWord:true,isCompetitionWord:true,isActive:true}});
 samples.slice(0,-1).forEach((x,i)=>words.unshift({wordId:`SEED-${i+1}`,spelling:x[0],gradeLevel:x[1],difficulty:x[2],definition:x[3],exampleSentence:x[4],pronunciationMetadata:'Standard English pronunciation',isPracticeWord:true,isCompetitionWord:true,isActive:true}));
 for(const [grade,list] of Object.entries(gradeCatalog)){
   list.forEach((spelling,index)=>{
     if(words.some(word=>word.spelling===spelling&&word.gradeLevel===grade))return;
     const difficulty=index%10<4?'Easy':index%10<8?'Medium':'Hard';
     const details=getCatalogDetails(spelling,grade);
     words.push({wordId:`CAT-${grade}-${index+1}`,spelling,gradeLevel:grade,difficulty,definition:details.definition,exampleSentence:details.exampleSentence,pronunciationMetadata:details.pronunciation,isPracticeWord:true,isCompetitionWord:true,isActive:true});
   });
 }
 const comp:any={competitionId:'C-2026-01',name:'Spring Spelling Showcase',gradeLevel:'6',description:'A demonstration competition for students in grades 5–8.',status:'Upcoming',rules:'Eliminate after 1 incorrect answer. Each participant receives one turn per round.',eliminationPolicy:'Eliminate after 1 incorrect answer',maxIncorrectAnswers:1,championshipRule:'FINAL CONFIRMATION WORD',currentRound:1,currentParticipantIndex:0,currentWordId:undefined,usedWordIds:[],winnerId:undefined,createdAt:'2026-01-05',date:'2026-12-10',judgeId:'u-judge',participants:participants.slice(0,5).map(p=>p.participantId),tieBreakerActive:false};
 return {version:1,users,participants,words,competitions:[comp],entries:participants.slice(0,5).map((p,i)=>({competitionId:comp.competitionId,participantId:p.participantId,status:'Active',correctCount:0,incorrectCount:0,registrationOrder:i+1})),attempts:[],practiceSessions:[],links:[{parentUserId:'u-parent',participantId:'PT-101'},{parentUserId:'u-parent',participantId:'PT-103'}],teacherLinks:['PT-101','PT-102','PT-103','PT-104','PT-105'].map(participantId=>({teacherUserId:'u-teacher',participantId})),audits:[],learnedMissedWords:[]};
};
