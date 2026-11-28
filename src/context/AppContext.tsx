import React,{createContext,useContext,useEffect,useState} from 'react';
import type {DB,User} from '../types';
import {storage} from '../services/store';
interface C{db:DB;setDB:(fn:(d:DB)=>DB)=>void;updateUser:(patch:Partial<User>)=>void;user:User|null;signin:(email:string,password:string)=>User|null;demo:(role:string)=>User|null;signout:()=>void}
const Ctx=createContext<C|null>(null);
export function AppProvider({children}:{children:React.ReactNode}){const [db,setDb]=useState(()=>storage.load());const [user,setUser]=useState<User|null>(()=>{try{return JSON.parse(localStorage.getItem('spellmaster-user')||'null')}catch{return null}});
const setDB=(fn:(d:DB)=>DB)=>setDb(d=>{const n=fn(d);storage.save(n);return n});
useEffect(()=>{if(user)localStorage.setItem('spellmaster-user',JSON.stringify(user));else localStorage.removeItem('spellmaster-user')},[user]);
const signin=(email:string,password:string)=>{const u=db.users.find(x=>x.email.toLowerCase()===email.toLowerCase()&&x.password===password)||null;if(u)setUser(u);return u};
const demo=(role:string)=>{const u=db.users.find(x=>x.role===role)||null;if(u)setUser(u);return u};
const updateUser=(patch:Partial<User>)=>{if(!user)return;const updated={...user,...patch};setUser(updated);setDB(d=>({...d,users:d.users.map(u=>u.userId===updated.userId?updated:u)}))};
return <Ctx.Provider value={{db,setDB,user,signin,demo,signout:()=>setUser(null),updateUser}}>{children}</Ctx.Provider>}
export const useApp=()=>useContext(Ctx)!;
