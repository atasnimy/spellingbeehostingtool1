
import {useState,useEffect} from 'react';
import {Layout} from '../components/Layout';
import {useApp} from '../context/AppContext';




export function Profile(){
 const {db,user,updateUser,setDB,signout}=useApp();
 const [name,setName]=useState(user?.name||'');
 const [email,setEmail]=useState(user?.email||'');
 const [password,setPassword]=useState('');
 const participant=db.participants.find(p=>p.participantId===user?.linkedParticipantId);
 const [grade,setGrade]=useState(participant?.grade||'6');
 const save=(event:any)=>{event.preventDefault();if(db.users.some(u=>u.userId!==user?.userId&&u.email.toLowerCase()===email.trim().toLowerCase())){alert('That email is already in use.');return}updateUser({name:name.trim(),email:email.trim(),...(password?{password}:{})});if(participant)setDB(d=>({...d,participants:d.participants.map(p=>p.participantId===participant.participantId?{...p,displayName:name.trim(),grade}:p)}));setPassword('');alert('Profile updated successfully.')};
 return <Layout title="Profile"><form onSubmit={save} className="card" style={{padding:24,maxWidth:600}}><h2>Profile Settings</h2><label className="label">Full name</label><input className="input" value={name} onChange={e=>setName(e.target.value)} required/><label className="label" style={{marginTop:14}}>Email</label><input className="input" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/><label className="label" style={{marginTop:14}}>New password</label><input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={6} placeholder="Leave blank to keep current password"/><p style={{textTransform:'capitalize',color:'#64748b'}}>Role: {user?.role}</p>{participant&&<><label className="label">Student grade</label><select className="input" value={grade} onChange={e=>setGrade(e.target.value)}>{[1,2,3,4,5,6,7,8].map(g=><option key={g} value={String(g)}>{`Grade ${g}`}</option>)}</select></>}<div style={{display:'flex',gap:10,marginTop:18}}><button className="btn btn-primary">Save Profile</button><button type="button" className="btn btn-secondary" onClick={signout}>Sign Out</button></div></form></Layout>}

export function ResultsView(){const{db}=useApp();return <div><h2>Competition Results</h2>{db.competitions.filter(c=>c.status==='Completed').map(c=>{const entries=db.entries.filter(e=>e.competitionId===c.competitionId).sort((a,b)=>b.correctCount-a.correctCount);return <div className="card table-wrap" key={c.competitionId} style={{padding:16,margin:'12px 0'}}><h3>{c.name}</h3><p>Winner: {c.winnerId?db.participants.find(p=>p.participantId===c.winnerId)?.displayName:'Not determined'} • Round {c.currentRound}</p><table className="table"><thead><tr><th>Participant</th><th>Status</th><th>Correct</th><th>Incorrect</th></tr></thead><tbody>{entries.map(e=><tr key={e.participantId}><td>{db.participants.find(p=>p.participantId===e.participantId)?.displayName}</td><td>{e.status}</td><td>{e.correctCount}</td><td>{e.incorrectCount}</td></tr>)}</tbody></table></div>})}</div>}

