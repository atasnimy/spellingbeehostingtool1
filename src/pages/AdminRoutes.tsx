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

 const participants=()=>{
  if(!participantName.trim())return;
  if(db.participants.some(p=>p.displayName.toLowerCase()===participantName.trim().toLowerCase()))return alert('Duplicate participant name');
  setDB(d=>({...d,participants:[...d.participants,{participantId:`PT-${Date.now().toString().slice(-6)}`,displayName:participantName.trim(),grade,status:'Active'}]}));
  setParticipantName('');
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
  <Route path="participants" element={<><div style={{display:'flex',gap:8}}><input className="input" placeholder="Participant name" style={{maxWidth:260}} value={participantName} onChange={e=>setParticipantName(e.target.value)}/><select className="input" style={{maxWidth:100}} value={grade} onChange={e=>setGrade(e.target.value)}>{[5,6,7,8,9].map(g=><option key={g}>{g}</option>)}</select><button className="btn btn-primary" onClick={participants}>Add Participant</button></div><div className="card table-wrap" style={{marginTop:16}}><table className="table"><thead><tr><th>ID</th><th>Name</th><th>Grade</th><th>Status</th></tr></thead><tbody>{db.participants.map(p=><tr key={p.participantId}><td>{p.participantId}</td><td>{p.displayName}</td><td>{p.grade}</td><td>{p.status}</td></tr>)}</tbody></table></div></>}/>
  <Route path="words" element={<WordBankPage admin/>}/>
  <Route path="competitions" element={<CompetitionAdminPage/>}/>
  <Route path="live" element={<LiveCompetitionOverview/>}/>
  <Route path="results" element={<ResultsView/>}/>
  <Route path="reports" element={<><h2>Reports</h2><button className="btn btn-primary" onClick={()=>storage.exportCSV(db.participants.map(p=>({participantId:p.participantId,name:p.displayName,grade:p.grade,status:p.status})),'participant-report.csv')}>Export Participant Report</button></>}/>
  <Route path="users" element={<div className="card table-wrap"><table className="table"><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{db.users.map(u=><tr key={u.userId}><td>{u.name}</td><td>{u.email}</td><td><select className="input" value={u.role} onChange={e=>changeUserRole(u,e.target.value as any)} style={{minWidth:120}}><option value="admin">Administrator</option><option value="judge">Judge</option><option value="teacher">Teacher</option><option value="parent">Parent</option><option value="student">Student</option></select></td></tr>)}</tbody></table></div>}/>
  <Route path="settings" element={<div className="card" style={{padding:24,maxWidth:600}}><h2>Administrator Settings</h2><form onSubmit={updateAdmin}><label className="label">Administrator name</label><input className="input" value={adminName} onChange={e=>setAdminName(e.target.value)} required/><label className="label" style={{marginTop:14}}>New password</label><input className="input" type="password" minLength={6} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Leave blank to keep current password"/><label className="label" style={{marginTop:14}}>Confirm new password</label><input className="input" type="password" minLength={6} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Re-enter new password"/><button className="btn btn-primary" style={{marginTop:18}}>Save Settings</button></form></div>}/>
 </Routes></Layout>;
}
