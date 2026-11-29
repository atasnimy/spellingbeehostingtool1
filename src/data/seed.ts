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
 const participants:any[]=[
  {name:'Ava Chen',email:'student1@spellingbee.supabase.co',grade:'6'},
  {name:'Noah Williams',email:'student2@spellingbee.supabase.co',grade:'6'},
  {name:'Mia Patel',email:'student3@spellingbee.supabase.co',grade:'7'},
  {name:'Leo Martin',email:'student4@spellingbee.supabase.co',grade:'7'},
  {name:'Zoe Davis',email:'student5@spellingbee.supabase.co',grade:'8'},
  {name:'Eli Brooks',email:'eli.brooks@spellingbee.test',grade:'5'},
  {name:'Lily Evans',email:'lily.evans@spellingbee.test',grade:'6'}
 ].map((participant,i)=>({participantId:`PT-${100+i+1}`,displayName:participant.name,email:participant.email,grade:participant.grade,status:'Active',userId:i<5?`u-s${i+1}`:undefined}));
 const words:any[]=[];
 for(let i=0;i<5;i++) users.push({userId:`u-s${i+1}`,name:participants[i].displayName,email:`student${i+1}@spellingbee.supabase.co`,password:'student123',role:'student',linkedParticipantId:participants[i].participantId,createdAt:'2026-01-01'});
 for(const [grade,list] of Object.entries(gradeCatalog)){
   list.forEach((spelling,index)=>{
     if(words.some(word=>word.spelling===spelling&&word.gradeLevel===grade))return;
     const difficulty=index<17?'Easy':index<34?'Medium':'Hard';
     const details=getCatalogDetails(spelling,grade);
     words.push({wordId:`CAT-${grade}-${index+1}`,spelling,gradeLevel:grade,difficulty,definition:details.definition,exampleSentence:details.exampleSentence,pronunciationMetadata:details.pronunciation,isPracticeWord:true,isCompetitionWord:true,isActive:true});
   });
 }
 const comp:any={competitionId:'C-2026-01',name:'Spring Spelling Showcase',gradeLevel:'6',description:'A demonstration competition for students in grades 5–8.',status:'Upcoming',rules:'Eliminate after 1 incorrect answer. Each participant receives one turn per round.',eliminationPolicy:'Eliminate after 1 incorrect answer',maxIncorrectAnswers:1,championshipRule:'FINAL CONFIRMATION WORD',roundsPerDifficulty:1,currentGradeLevel:'6',currentRound:1,currentParticipantIndex:0,currentWordId:undefined,usedWordIds:[],winnerId:undefined,createdAt:'2026-01-05',date:'2026-12-10',judgeId:'u-judge',participants:participants.slice(0,5).map(p=>p.participantId),tieBreakerActive:false};
 return {version:1,users,participants,words,competitions:[comp],entries:participants.slice(0,5).map((p,i)=>({competitionId:comp.competitionId,participantId:p.participantId,status:'Active',correctCount:0,incorrectCount:0,registrationOrder:i+1})),attempts:[],practiceSessions:[],links:[{parentUserId:'u-parent',participantId:'PT-101'},{parentUserId:'u-parent',participantId:'PT-103'}],teacherLinks:['PT-101','PT-102','PT-103','PT-104','PT-105'].map(participantId=>({teacherUserId:'u-teacher',participantId})),audits:[],learnedMissedWords:[]};
};
