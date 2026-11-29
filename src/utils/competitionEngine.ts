import type {Competition,DB,Attempt} from '../types';
import {uid} from '../services/store';
export function eligibleIds(db:DB,c:Competition){return c.participants.filter(id=>db.entries.find(e=>e.competitionId===c.competitionId&&e.participantId===id)?.status==='Active')}
export function difficultyForRound(c:Competition){const rounds=c.roundsPerDifficulty||1;const difficultyIndex=Math.floor((c.currentRound-1)/rounds);return difficultyIndex===0?'Easy':difficultyIndex===1?'Medium':'Hard'}
export function getWord(db:DB,c:Competition,difficulty?:string){
  const selected=difficulty||difficultyForRound(c);
  const grades=['1','2','3','4','5','6','7','8','Highschool'];
  let index=Math.max(0,grades.indexOf(c.currentGradeLevel));
  for(;index<grades.length;index++){
    const grade=grades[index];
    const pool=db.words.filter(w=>w.isActive&&w.isCompetitionWord&&w.gradeLevel===grade&&w.difficulty===selected&&!c.usedWordIds.includes(w.wordId));
    if(pool.length){c.currentGradeLevel=grade;return pool[Math.floor(Math.random()*pool.length)]}
  }
  return null;
}
function declareWinner(db:DB,c:Competition,participantId:string){c.winnerId=participantId;c.status='Completed';c.currentWordId=undefined;const entry=db.entries.find(x=>x.competitionId===c.competitionId&&x.participantId===participantId);if(entry)entry.status='Winner';const participant=db.participants.find(p=>p.participantId===participantId);if(participant)participant.status='Winner'}
export function recordAnswer(db:DB,c:Competition,participantId:string,wordId:string,correct:boolean,judgeId:string){if(c.status!=='Active')throw new Error('Competition must be active');const entry=db.entries.find(e=>e.competitionId===c.competitionId&&e.participantId===participantId);if(!entry||entry.status==='Eliminated'||entry.status==='Winner')throw new Error('Participant is not eligible');if(c.usedWordIds.includes(wordId))throw new Error('This word has already been used in the competition');
const duplicate=db.attempts.find(a=>a.competitionId===c.competitionId&&a.round===c.currentRound&&a.participantId===participantId&&a.wordId===wordId);if(duplicate)throw new Error('This turn has already been recorded');
const attempt:Attempt={attemptId:uid('A'),competitionId:c.competitionId,round:c.currentRound,participantId,wordId,correct,sequence:db.attempts.filter(a=>a.competitionId===c.competitionId&&a.round===c.currentRound).length+1,judgeId,timestamp:new Date().toISOString()};db.attempts.push(attempt);c.usedWordIds.push(wordId);c.currentWordId=undefined;if(correct)entry.correctCount++;else entry.incorrectCount++;
if(c.tieBreakerActive){if(c.championshipRule==='FINAL CONFIRMATION WORD'){if(correct)declareWinner(db,c,participantId);else c.status='Paused';return attempt}}
if(!correct&&entry.incorrectCount>=c.maxIncorrectAnswers){entry.status='Eliminated';const participant=db.participants.find(p=>p.participantId===participantId);if(participant)participant.status='Eliminated'}
advanceTurn(db,c,participantId,eligibleIds(db,c).length,correct);return attempt}
export function advanceTurn(db:DB,c:Competition,lastParticipantId?:string,participantCountBeforeAdvance=0,correct=false){const ids=eligibleIds(db,c);if(ids.length===0){c.status='Paused';c.currentWordId=undefined;return}
if(ids.length===1&&c.championshipRule==='LAST PARTICIPANT STANDING'){declareWinner(db,c,ids[0]);return}
if(ids.length===1&&c.championshipRule==='FINAL CONFIRMATION WORD'&&!c.tieBreakerActive){c.tieBreakerActive=true;c.status='Active';c.currentRound++;c.currentParticipantIndex=c.participants.indexOf(ids[0]);c.currentWordId=undefined;return}
if(ids.length===1&&c.championshipRule==='SUDDEN-DEATH TIE-BREAKER'&&!c.tieBreakerActive){c.tieBreakerActive=true;c.status='Active';c.currentRound++;c.currentParticipantIndex=c.participants.indexOf(ids[0]);c.currentWordId=undefined;return}
if(lastParticipantId){const lastIndex=c.participants.indexOf(lastParticipantId);let nextIndex=-1;for(let offset=1;offset<=c.participants.length;offset++){const candidate=c.participants[(lastIndex+offset)%c.participants.length];if(ids.includes(candidate)){nextIndex=c.participants.indexOf(candidate);break}}
if(nextIndex>=0)c.currentParticipantIndex=nextIndex}
const attemptsThisRound=db.attempts.filter(a=>a.competitionId===c.competitionId&&a.round===c.currentRound).length;if(participantCountBeforeAdvance>0&&attemptsThisRound>=participantCountBeforeAdvance){c.currentRound++;const next=eligibleIds(db,c)[0];if(next)c.currentParticipantIndex=c.participants.indexOf(next)}}
