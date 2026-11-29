export type Role='admin'|'judge'|'teacher'|'parent'|'student';
export type ParticipantStatus='Active'|'Eliminated'|'Winner';
export interface User{userId:string;name:string;email:string;password:string;role:Role;linkedParticipantId?:string;createdAt:string}
export interface Participant{participantId:string;displayName:string;email:string;grade:string;status:ParticipantStatus;userId?:string}
export interface Word{wordId:string;spelling:string;gradeLevel:string;difficulty:'Easy'|'Medium'|'Hard';definition:string;exampleSentence:string;pronunciationMetadata:string;isPracticeWord:boolean;isCompetitionWord:boolean;isActive:boolean}
export interface Entry{competitionId:string;participantId:string;status:ParticipantStatus;correctCount:number;incorrectCount:number;registrationOrder:number}
export interface Attempt{attemptId:string;competitionId:string;round:number;participantId:string;wordId:string;correct:boolean;sequence:number;judgeId:string;timestamp:string}
export interface PracticeAttempt{wordId:string;correct:boolean;timestamp:string}
export interface PracticeSession{sessionId:string;participantId:string;date:string;score:number;totalWords:number;correctAnswers:number;incorrectAnswers:number;attemptedWords:PracticeAttempt[]}
export interface Competition{competitionId:string;name:string;gradeLevel:string;description:string;status:'Draft'|'Upcoming'|'Active'|'Paused'|'Completed';rules:string;eliminationPolicy:string;maxIncorrectAnswers:number;championshipRule:'LAST PARTICIPANT STANDING'|'FINAL CONFIRMATION WORD'|'SUDDEN-DEATH TIE-BREAKER';roundsPerDifficulty:number;currentGradeLevel:string;currentRound:number;currentParticipantIndex:number;currentWordId?:string;usedWordIds:string[];winnerId?:string;createdAt:string;date:string;judgeId:string;participants:string[];tieBreakerActive?:boolean}
export interface LearnedMissedWord{participantId:string;wordId:string;learnedAt:string}
export interface AuditEvent{eventId:string;action:string;entityType:string;entityId:string;userId:string;previousValue?:string;newValue?:string;timestamp:string}
export interface DB{version:number;users:User[];participants:Participant[];words:Word[];competitions:Competition[];entries:Entry[];attempts:Attempt[];practiceSessions:PracticeSession[];links:{parentUserId:string;participantId:string}[];teacherLinks:{teacherUserId:string;participantId:string}[];audits:AuditEvent[];learnedMissedWords:LearnedMissedWord[]}
