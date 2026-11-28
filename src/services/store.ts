import {seedDB} from '../data/seed';
import type {DB} from '../types';
const KEY='spellmaster-db-v1';
export const storage={load():DB{try{const raw=localStorage.getItem(KEY);if(raw){const db=JSON.parse(raw);if(db.version===1)return db}}catch{}const db=seedDB();localStorage.setItem(KEY,JSON.stringify(db));return db},save(db:DB){localStorage.setItem(KEY,JSON.stringify(db))},reset(){localStorage.removeItem(KEY);return this.load()},exportCSV(rows:any[],filename:string){const keys=Object.keys(rows[0]||{});const csv=[keys.join(','),...rows.map(r=>keys.map(k=>`"${String(r[k]??'').replaceAll('"','""')}"`).join(','))].join('\n');const blob=new Blob([csv],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();URL.revokeObjectURL(a.href)}};
export const uid=(p:string)=>`${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}`;
