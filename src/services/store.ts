import {seedDB} from '../data/seed';
import {gradeCatalog} from '../data/wordCatalog';
import {getCatalogDetails} from '../data/wordDetails';
import type {DB} from '../types';
const KEY='spellmaster-db-v1';

function mergeCatalog(db:DB):DB{
  const words:any[]=[];
  const seen=new Set<string>();
  for(const [grade,list] of Object.entries(gradeCatalog)){
    list.forEach((spelling,index)=>{
      const normalized=spelling.toLowerCase().trim();
      if(seen.has(normalized))return;
      seen.add(normalized);
      const difficulty=index<17?'Easy':index<34?'Medium':'Hard';
      const details=getCatalogDetails(normalized,grade);
      words.push({wordId:`CAT-${grade}-${index+1}`,spelling:normalized,gradeLevel:grade,difficulty,definition:details.definition,exampleSentence:details.exampleSentence,pronunciationMetadata:details.pronunciation,isPracticeWord:true,isCompetitionWord:true,isActive:true});
    });
  }
  return {
    ...db,
    participants:db.participants.map(participant=>({
      ...participant,
      email:participant.email||''
    })),
    words,
    learnedMissedWords:db.learnedMissedWords||[]
  };
}

export const storage={load():DB{try{const raw=localStorage.getItem(KEY);if(raw){const db=JSON.parse(raw);if(db.version===1){const upgraded=mergeCatalog(db);localStorage.setItem(KEY,JSON.stringify(upgraded));return upgraded}}}catch{}const db=seedDB();localStorage.setItem(KEY,JSON.stringify(db));return db},save(db:DB){localStorage.setItem(KEY,JSON.stringify(db))},reset(){localStorage.removeItem(KEY);return this.load()},exportCSV(rows:any[],filename:string){const keys=Object.keys(rows[0]||{});const csv=[keys.join(','),...rows.map(r=>keys.map(k=>`"${String(r[k]??'').replaceAll('"','""')}"`).join(','))].join('\n');const blob=new Blob([csv],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();URL.revokeObjectURL(a.href)}};
export const uid=(p:string)=>`${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}`;
