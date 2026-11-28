import React,{createContext,useContext,useEffect,useState} from 'react';
import type {DB,User} from '../types';
import {storage} from '../services/store';
import {supabase,supabaseConfigured} from '../services/supabaseClient';
interface C{db:DB;setDB:(fn:(d:DB)=>DB)=>void;updateUser:(patch:Partial<User>)=>Promise<void>;user:User|null;signin:(email:string,password:string)=>Promise<User|null>;demo:(role:string)=>User|null;signout:()=>Promise<void>}
const Ctx=createContext<C|null>(null);
export function AppProvider({children}:{children:React.ReactNode}){const [db,setDb]=useState(()=>storage.load());const [user,setUser]=useState<User|null>(()=>{try{return JSON.parse(localStorage.getItem('spellmaster-user')||'null')}catch{return null}});
const setDB=(fn:(d:DB)=>DB)=>setDb(d=>{const n=fn(d);storage.save(n);return n});
useEffect(()=>{if(user)localStorage.setItem('spellmaster-user',JSON.stringify(user));else localStorage.removeItem('spellmaster-user')},[user]);
const signin=async (email:string,password:string):Promise<User|null>=>{if(supabaseConfigured&&supabase){const auth=await supabase.auth.signInWithPassword({email,password});if(auth.error)return null;const authUser=auth.data.user;const profile=await supabase.from('profiles').select('*').eq('id',authUser.id).maybeSingle();if(profile.data){const u:User={userId:authUser.id,name:profile.data.name,email:authUser.email||email,password:'',role:profile.data.role,linkedParticipantId:profile.data.linked_participant_id||undefined,createdAt:profile.data.created_at||new Date().toISOString()};setUser(u);return u}};const u=db.users.find(x=>x.email.toLowerCase()===email.toLowerCase()&&x.password===password)||null;if(u)setUser(u);return u};
const demo=(role:string)=>{const u=db.users.find(x=>x.role===role)||null;if(u)setUser(u);return u};
const updateUser=async(patch:Partial<User>)=>{if(!user)return;const updated={...user,...patch};setUser(updated);setDB(d=>({...d,users:d.users.map(u=>u.userId===updated.userId?updated:u)}));if(supabaseConfigured&&supabase){if(patch.password)await supabase.auth.updateUser({password:patch.password});if(patch.name)await supabase.from('profiles').update({name:patch.name}).eq('id',user.userId);if(patch.email)await supabase.auth.updateUser({email:patch.email})}};
const signout=async()=>{if(supabaseConfigured&&supabase)await supabase.auth.signOut();setUser(null)};
useEffect(()=>{if(!supabaseConfigured)return;const client=supabase;if(!client)return;client.auth.getSession().then(async result=>{if(!result.data.session)return;const authUser=result.data.session.user;const profile=await client.from('profiles').select('*').eq('id',authUser.id).maybeSingle();if(profile.data)setUser({userId:authUser.id,name:profile.data.name,email:authUser.email||'',password:'',role:profile.data.role,linkedParticipantId:profile.data.linked_participant_id||undefined,createdAt:profile.data.created_at||new Date().toISOString()})})},[]);
return <Ctx.Provider value={{db,setDB,user,signin,demo,signout,updateUser}}>{children}</Ctx.Provider>}
export const useApp=()=>useContext(Ctx)!;
