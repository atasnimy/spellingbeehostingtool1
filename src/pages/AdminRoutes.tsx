import {Routes,Route} from 'react-router-dom';
import {useState} from 'react';
import {Layout} from '../components/Layout';
import {useApp} from '../context/AppContext';
import {storage} from '../services/store';
import {WordBankPage} from './WordBankPage';
import {CompetitionAdminPage,LiveCompetitionOverview} from './CompetitionAdminPage';
import {ResultsView} from './RolePages';

export function AdminRoutes(){
 const {db,setDB,user,updateUser}=useApp();
 const [participantName,setParticipantName]=useState('');
 const [participantEmail,setParticipantEmail]=useState('');
 const [grade,setGrade]=useState('6');
 const [adminName,setAdminName]=useState(user?.name||'');
 const [newPassword,setNewPassword]=useState('');
 const [confirmPassword,setConfirmPassword]=useState('');
 const [selectedCompetitionId,setSelectedCompetitionId]=useState<string|null>(null);

 const changeUserRole=async(target:any,role:'admin'|'judge'|'teacher'|'parent'|'student')=>{
  if(target.role===role)return;
  if(!window.confirm(`Confirm changing ${target.name}'s role from ${target.role} to ${role}?`))return;
  if(target.userId===user?.userId&&!window.confirm('This is your own account. Confirming may immediately remove administrator access.'))return;
  setDB(d=>({...d,users:d.users.map(u=>u.userId===target.userId?{...u,role}:u)}));
 };

 const nextParticipantId=()=>{
  const maxId=db.participants.reduce((max,participant)=>{
   const parsed=Number(participant.participantId.replace(/^PT-/,''));
   if(Number.isNaN(parsed))return max;
   return Math.max(max,parsed);
  },100);
  return `PT-${String(maxId+1).padStart(3,'0')}`;
 };

 const participants=()=>{
  const name=participantName.trim();
  const email=participantEmail.trim().toLowerCase();
  if(!name)return alert('Full name is required.');
  if(!email)return alert('Email is required.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return alert('Enter a valid email address.');
  if(db.participants.some(p=>p.displayName.toLowerCase()===name.toLowerCase()))return alert('Duplicate participant name');
  if(db.participants.some(p=>(p.email||'').toLowerCase()===email))return alert('Duplicate participant email');
  if(db.users.some(u=>u.email.toLowerCase()===email))return alert('That email is already in use by a user account.');
  setDB(d=>({...d,participants:[...d.participants,{participantId:nextParticipantId(),displayName:name,email,grade,status:'Active'}]}));
  setParticipantName('');
  setParticipantEmail('');
  setGrade('6');
 };

 const updateAdmin=async(event:any)=>{
  event.preventDefault();
  const name=adminName.trim();
  if(!name)return alert('Name is required.');
  if(newPassword||confirmPassword){
   if(newPassword.length<6)return alert('Password must be at least 6 characters.');
   if(newPassword!==confirmPassword)return alert('Passwords do not match.');
  }
  await updateUser({name,...(newPassword?{password:newPassword}:{})});
  setNewPassword('');setConfirmPassword('');
  alert('Administrator settings updated successfully.');
 };

 const dash=<><div className="card" style={{padding:20}}>Welcome, {user?.name}.</div><div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:16,marginTop:16}}>{db.competitions.map(c=><div key={c.competitionId} className="card" style={{padding:16,borderRadius:8,position:'relative',cursor:'pointer'}} onClick={()=>setSelectedCompetitionId(c.competitionId)}><div style={{fontSize:18,fontWeight:500}}>{c.name}</div><div style={{fontSize:14,color:'#666',marginTop:4}}>{new Date(c.date).toLocaleDateString('en-US')}</div><div style={{position:'absolute',top:16,right:16,fontSize:12,color:'#999'}}>{c.status}</div></div>)}</div></>;

 return <Layout title="Administrator"><Routes>
  <Route path="dashboard" element={dash}/>
    <Route path="participants" element={<><form onSubmit={event=>{event.preventDefault();participants();}} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:8,alignItems:'end'}}><div><label className="label">Full name</label><input className="input" placeholder="Participant full name" value={participantName} onChange={e=>setParticipantName(e.target.value)} required/></div><div><label className="label">Grade</label><select className="input" value={grade} onChange={e=>setGrade(e.target.value)}>{[1,2,3,4,5,6,7,8,9,10,11,12].map(g=><option key={g} value={String(g)}>{`Grade ${g}`}</option>)}</select></div><div><label className="label">Email</label><input className="input" type="email" placeholder="participant@email.com" value={participantEmail} onChange={e=>setParticipantEmail(e.target.value)} required/></div><button type="submit" className="btn btn-primary">Add Participant</button></form><div className="card table-wrap" style={{marginTop:16}}><table className="table"><thead><tr><th>ID</th><th>Full Name</th><th>Email</th><th>Grade</th><th>Status</th></tr></thead><tbody>{db.participants.map(p=><tr key={p.participantId}><td>{p.participantId}</td><td>{p.displayName}</td><td>{p.email||'—'}</td><td>{p.grade}</td><td>{p.status}</td></tr>)}</tbody></table></div></>}/>
  <Route path="words" element={<WordBankPage admin/>}/>
  <Route path="competitions" element={<CompetitionAdminPage/>}/>
  <Route path="live" element={<LiveCompetitionOverview/>}/>
  <Route path="results" element={<ResultsView/>}/>
    <Route path="reports" element={<><h2>Reports</h2><button className="btn btn-primary" onClick={()=>storage.exportCSV(db.participants.map(p=>({participantId:p.participantId,name:p.displayName,email:p.email||'',grade:p.grade,status:p.status})),'participant-report.csv')}>Export Participant Report</button></>}/>
  <Route path="users" element={<div className="card table-wrap"><table className="table"><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{db.users.map(u=><tr key={u.userId}><td>{u.name}</td><td>{u.email}</td><td><select className="input" value={u.role} onChange={e=>changeUserRole(u,e.target.value as any)} style={{minWidth:120}}><option value="admin">Administrator</option><option value="judge">Judge</option><option value="teacher">Teacher</option><option value="parent">Parent</option><option value="student">Student</option></select></td></tr>)}</tbody></table></div>}/>
  <Route path="settings" element={<div className="card" style={{padding:24,maxWidth:600}}><h2>Administrator Settings</h2><form onSubmit={updateAdmin}><label className="label">Administrator name</label><input className="input" value={adminName} onChange={e=>setAdminName(e.target.value)} required/><label className="label" style={{marginTop:14}}>New password</label><input className="input" type="password" minLength={6} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Leave blank to keep current password"/><label className="label" style={{marginTop:14}}>Confirm new password</label><input className="input" type="password" minLength={6} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Re-enter new password"/><button className="btn btn-primary" style={{marginTop:18}}>Save Settings</button></form></div>}/>
 </Routes></Layout>;
}
