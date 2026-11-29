// Competition administration and live scoring view.
import {useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useApp} from '../context/AppContext';
import {uid} from '../services/store';

export function CompetitionAdminPage(){
  const {db,setDB,user}=useApp();
  const [showForm,setShowForm]=useState(false);
  const [creating,setCreating]=useState(false);
  const createLock=useRef(false);
  const [title,setTitle]=useState('');
  const [grade,setGrade]=useState('6');
  const [date,setDate]=useState('');
  const [description,setDescription]=useState('');
  const [judgeId,setJudgeId]=useState(db.users.find(u=>u.role==='judge')?.userId||'');
  const [selected,setSelected]=useState<string[]>([]);
  const [rules,setRules]=useState('Eliminate a participant after 1 incorrect answer. Final Confirmation Word: The last participant must spell one additional unused word correctly to become champion. Each eligible participant receives one turn per round.');
  const [maxIncorrect,setMaxIncorrect]=useState(1);
  const [championship,setChampionship]=useState<'LAST PARTICIPANT STANDING'|'FINAL CONFIRMATION WORD'|'SUDDEN-DEATH TIE-BREAKER'>('FINAL CONFIRMATION WORD');
  const [roundsPerDifficulty,setRoundsPerDifficulty]=useState(1);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [editTitle,setEditTitle]=useState('');
  const [editGrade,setEditGrade]=useState('6');
  const [editDate,setEditDate]=useState('');
  const [editDescription,setEditDescription]=useState('');
  const [editJudge,setEditJudge]=useState('');
  const [editMax,setEditMax]=useState(1);
  const [editRounds,setEditRounds]=useState(1);
  const [editChampionship,setEditChampionship]=useState<'LAST PARTICIPANT STANDING'|'FINAL CONFIRMATION WORD'|'SUDDEN-DEATH TIE-BREAKER'>('FINAL CONFIRMATION WORD');
  const [editParticipants,setEditParticipants]=useState<string[]>([]);
  const [detailsId,setDetailsId]=useState<string|null>(null);
  const [duplicateGuard,setDuplicateGuard]=useState<string[]>([]);

  const toggleParticipant=(id:string)=>setSelected(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);

  const championshipExplanation=(rule:string)=>rule==='LAST PARTICIPANT STANDING'? 'Last Participant Standing: The final remaining participant is declared champion.':rule==='FINAL CONFIRMATION WORD'? 'Final Confirmation Word: The last participant must spell one additional unused word correctly to become champion.':'Sudden-Death: Tied or unresolved participants continue using unused words until one champion remains.';
  const generatedRules=(max:number,rule:string)=>`Eliminate a participant after ${max} incorrect answer${max===1?'':'s'}. ${championshipExplanation(rule)} Each eligible participant receives one turn per round.`;

  const create=()=>{
    if(createLock.current)return;
    if(!title.trim())return alert('Please fill out: Competition title.');
    if(!grade.trim())return alert('Please fill out: Grade level.');
    if(!date.trim())return alert('Please fill out: Competition date.');
    const today=new Date();today.setHours(0,0,0,0);const selectedDate=new Date(`${date}T00:00:00`);if(selectedDate<today)return alert('Competition date cannot be before today.');
    if(!judgeId)return alert('Please fill out: Assigned judge.');
    if(selected.length<2)return alert('Please register at least two participants.');
    if(!rules.trim())return alert('Please fill out: Elimination and championship rules.');
    if(!championship)return alert('Please choose a championship rule.');
    if(roundsPerDifficulty<1)return alert('Please fill out: Rounds at each difficulty.');
    createLock.current=true;setCreating(true);
    const id=`C-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,6)}`;
    setDB(d=>({...d,competitions:[...d.competitions,{competitionId:id,name:title.trim(),gradeLevel:grade,description:description.trim()||'Spelling bee competition',status:'Draft',rules,eliminationPolicy:`Eliminate after ${maxIncorrect} incorrect answer${maxIncorrect===1?'':'s'}`,maxIncorrectAnswers:maxIncorrect,championshipRule:championship,roundsPerDifficulty,currentGradeLevel:grade,currentRound:1,currentParticipantIndex:0,usedWordIds:[],createdAt:new Date().toISOString(),date:date||new Date().toISOString().slice(0,10),judgeId,participants:selected,tieBreakerActive:false}],entries:[...d.entries,...selected.map((participantId,index)=>({competitionId:id,participantId,status:'Active' as const,correctCount:0,incorrectCount:0,registrationOrder:index+1}))],audits:[...d.audits,{eventId:uid('E'),action:'Competition created',entityType:'Competition',entityId:id,userId:user!.userId,timestamp:new Date().toISOString()}]}));
    setTitle('');setDescription('');setSelected([]);setShowForm(false);createLock.current=false;setCreating(false);
  };

  const removeCompetition=(competitionId:string,name:string)=>{
    if(!window.confirm(`Remove “${name}” permanently? This also removes its registered entries and attempts.`))return;
    setDB(d=>({...d,competitions:d.competitions.filter(c=>c.competitionId!==competitionId),entries:d.entries.filter(e=>e.competitionId!==competitionId),attempts:d.attempts.filter(a=>a.competitionId!==competitionId),audits:[...d.audits,{eventId:uid('E'),action:'Competition removed',entityType:'Competition',entityId:competitionId,userId:user!.userId,timestamp:new Date().toISOString()}]}));
  };

  const start=(competitionId:string)=>{
    const c=db.competitions.find(x=>x.competitionId===competitionId);if(!c)return;if(c.participants.length<2)return alert('At least two participants are required.');
    setDB(d=>({...d,competitions:d.competitions.map(x=>x.competitionId===competitionId?{...x,status:c.status==='Draft'?'Upcoming':'Active'}:x)}));
  };

  const editCompetition=(competitionId:string)=>{
    const c=db.competitions.find(x=>x.competitionId===competitionId);if(!c)return;if(c.status==='Active'||c.status==='Paused'||c.status==='Completed')return alert('Competition rules can only be edited before the competition starts.');
    setEditingId(competitionId);
    setEditTitle(c.name);
    setEditGrade(c.gradeLevel);
    setEditDate(c.date.slice(0,10));
    setEditDescription(c.description);
    setEditJudge(c.judgeId);
    setEditMax(c.maxIncorrectAnswers);
    setEditRounds(c.roundsPerDifficulty);
    setEditChampionship(c.championshipRule);
    setEditParticipants(c.participants);
  };

  const saveEdit=()=>{
    if(editingId===null)return;
    const id=editingId;const name=editTitle.trim();if(!name)return alert('Competition title is required.');if(editParticipants.length<2)return alert('At least two participants are required.');if(!editJudge)return alert('Assigned judge is required.');
    setDB(d=>{const competition=d.competitions.find(x=>x.competitionId===id);if(!competition)return d;if(['Active','Paused','Completed'].includes(competition.status))return d;
      const existing=d.entries.filter(e=>e.competitionId===id);const entries=editParticipants.map((participantId,index)=>existing.find(e=>e.participantId===participantId)||{competitionId:id,participantId,status:'Active' as const,correctCount:0,incorrectCount:0,registrationOrder:index+1}).map((entry,index)=>({...entry,registrationOrder:index+1}));
      return {...d,competitions:d.competitions.map(x=>x.competitionId===id?{...x,name,gradeLevel:editGrade,date:editDate||new Date().toISOString().slice(0,10),description:editDescription.trim(),judgeId:editJudge,maxIncorrectAnswers:editMax,roundsPerDifficulty:editRounds,championshipRule:editChampionship,eliminationPolicy:`Eliminate a participant after ${editMax} incorrect answer${editMax===1?'':'s'}`,rules:generatedRules(editMax,editChampionship),participants:editParticipants,currentGradeLevel:editGrade}:x),entries:d.entries.filter(e=>e.competitionId!==id).concat(entries),audits:[...d.audits,{eventId:uid('E'),action:'Competition edited before start',entityType:'Competition',entityId:id,userId:user!.userId,timestamp:new Date().toISOString()}]}});
    setEditingId(null);
  };

  return <div style={{width:'100%'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><h2 style={{marginTop:0}}>Competition Management</h2><button className="btn btn-primary" onClick={()=>setShowForm(!showForm)}>{showForm?'Close':'Create Competition'}</button></div>

    {showForm&&<div className="card" style={{padding:20,marginBottom:16}}>
      <h3 style={{marginTop:0}}>Create a Competition</h3>
      <div className="responsive-grid" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:14}}>
        <label><strong>Competition title</strong><input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="District Spelling Bee"/></label>
        <label><strong>Grade level</strong><select className="input" value={grade} onChange={e=>setGrade(e.target.value)}>{['1','2','3','4','5','6','7','8','Highschool'].map(g=><option key={g} value={g}>{g==='Highschool'?'Highschool':`Grade ${g}`}</option>)}</select></label>
        <label><strong>Competition date</strong><input className="input" type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
        <label><strong>Assigned judge</strong><select className="input" value={judgeId} onChange={e=>setJudgeId(e.target.value)}><option value="">Select judge</option>{db.users.filter(u=>u.role==='judge').map(u=><option key={u.userId} value={u.userId}>{u.name}</option>)}</select></label>
        <label style={{gridColumn:'1/-1'}}><strong>Description</strong><textarea className="input" value={description} onChange={e=>setDescription(e.target.value)} rows={3}/></label>
      </div>

      <div className="responsive-grid" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:14,marginTop:14}}>
        <label><strong>Maximum incorrect answers</strong><input className="input" type="number" min={1} max={5} value={maxIncorrect} onChange={e=>{const value=Math.max(1,Math.min(5,+e.target.value||1));setMaxIncorrect(value);setRules(generatedRules(value,championship))}}/></label>
        <label><strong>Championship rule</strong><select className="input" value={championship} onChange={e=>{const rule=e.target.value as any;setChampionship(rule);setRules(generatedRules(maxIncorrect,rule))}}><option>LAST PARTICIPANT STANDING</option><option>FINAL CONFIRMATION WORD</option><option>SUDDEN-DEATH TIE-BREAKER</option></select></label>
      </div>
      <label style={{display:'block',marginTop:14}}><strong>Elimination and championship rules</strong><textarea className="input" value={rules} onChange={e=>setRules(e.target.value)} rows={3}/></label>
      <div className="responsive-grid" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:14,marginTop:14}}>
        <label><strong>Rounds at each difficulty</strong><input className="input" type="number" min={1} max={5} value={roundsPerDifficulty} onChange={e=>setRoundsPerDifficulty(+e.target.value)}/><small>Easy for this many rounds, then Medium, then Hard.</small></label>
      </div>
      <div className="card" style={{marginTop:14,padding:14}}>
        <strong>Register participants</strong>
        <small style={{display:'block',color:'#64748b',margin:'4px 0 10px'}}>At least two participants are required.</small>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:8}}>
          {db.participants.map(p=><label key={p.participantId} style={{display:'flex',gap:8,alignItems:'center',padding:8,border:'1px solid #e2e8f0',borderRadius:8}}><input type="checkbox" checked={selected.includes(p.participantId)} onChange={()=>toggleParticipant(p.participantId)} /><span>{p.displayName}<small style={{display:'block',color:'#64748b'}}>Grade {p.grade}</small></span></label>)}
        </div>
      </div>
      <button className="btn btn-primary" disabled={creating} style={{marginTop:14}} onClick={create}>{creating?'Creating...':'Create Draft Competition'}</button>
    </div>}

    <div style={{display:'grid',gap:12}}>
      {db.competitions.map(c=>{
        const judge=db.users.find(u=>u.userId===c.judgeId);
        return <div className="card" key={c.competitionId} style={{padding:18}}>
          <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',flexWrap:'wrap'}}>
            <div><h3 style={{margin:'0 0 6px'}}>{c.name}</h3><small>{c.status} • Grade {c.gradeLevel} • {c.participants.length} participants • Judge: {judge?.name||'Unassigned'}</small></div>
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              {(c.status==='Draft'||c.status==='Upcoming')&&<button className="btn btn-primary" onClick={()=>start(c.competitionId)}>{c.status==='Draft'?'Confirm & List Upcoming':'Start'}</button>}
              {['Active','Paused','Completed'].includes(c.status)?<Link className="btn btn-secondary" to="/admin/live" style={{textDecoration:'none'}}>View Live Scoring</Link>:<button className="btn btn-secondary" onClick={()=>setDetailsId(detailsId===c.competitionId?null:c.competitionId)}>View Details</button>}
              <button className="btn btn-secondary" onClick={()=>editCompetition(c.competitionId)}>Edit</button>
              <button className="btn btn-secondary" style={{color:'#b91c1c'}} onClick={()=>removeCompetition(c.competitionId,c.name)}>Remove</button>
            </div>
          </div>
          {detailsId===c.competitionId&&<div style={{marginTop:12,display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:12}}>
            <div><strong>Participants</strong>{c.participants.map(pId=>{const p=db.participants.find(p=>p.participantId===pId);return <div key={pId} style={{padding:8,border:'1px solid #e2e8f0',borderRadius:8}}>{p?.displayName} <small style={{color:'#64748b'}}>Grade {p?.grade}</small></div>})}</div>
            <div><strong>Rules</strong><div style={{padding:8,border:'1px solid #e2e8f0',borderRadius:8}}>{c.rules}</div></div>
            <div><strong>Elimination Policy</strong><div style={{padding:8,border:'1px solid #e2e8f0',borderRadius:8}}>{c.eliminationPolicy}</div></div>
            <div><strong>Competition Date</strong><div style={{padding:8,border:'1px solid #e2e8f0',borderRadius:8}}>{c.date ? new Date(`${c.date.slice(0,10)}T00:00:00`).toLocaleDateString(undefined,{year:'numeric',month:'numeric',day:'numeric'}) : 'Not set'}</div></div>
          </div>}
        </div>
      })}
    </div>

    {editingId!==null&&<div role="dialog" aria-modal="true" aria-label="Editing Competition" style={{position:'fixed',inset:0,zIndex:50,background:'rgba(15,23,42,.55)',display:'grid',placeItems:'center',padding:20}}>
      <div className="card" style={{width:'min(900px,100%)',maxHeight:'90vh',overflowY:'auto',padding:20}}>
        <h3 style={{marginTop:0}}>Editing Competition</h3>
        <div className="responsive-grid" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:14}}>
          <label><strong>Competition title</strong><input className="input" value={editTitle} onChange={e=>setEditTitle(e.target.value)}/></label>
          <label><strong>Grade level</strong><select className="input" value={editGrade} onChange={e=>setEditGrade(e.target.value)}>{['1','2','3','4','5','6','7','8','Highschool'].map(g=><option key={g} value={g}>{g==='Highschool'?'Highschool':`Grade ${g}`}</option>)}</select></label>
          <label><strong>Competition date</strong><input className="input" type="date" value={editDate} onChange={e=>setEditDate(e.target.value)}/></label>
          <label><strong>Assigned judge</strong><select className="input" value={editJudge} onChange={e=>setEditJudge(e.target.value)}><option value="">Select judge</option>{db.users.filter(u=>u.role==='judge').map(u=><option key={u.userId} value={u.userId}>{u.name}</option>)}</select></label>
          <label style={{gridColumn:'1/-1'}}><strong>Description</strong><textarea className="input" value={editDescription} onChange={e=>setEditDescription(e.target.value)} rows={3}/></label>
        </div>
        <div className="responsive-grid" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:14,marginTop:14}}>
          <label><strong>Maximum incorrect answers</strong><input className="input" type="number" min={1} max={5} value={editMax} onChange={e=>setEditMax(Math.max(1,Math.min(5,+e.target.value||1)))}/></label>
          <label><strong>Championship rule</strong><select className="input" value={editChampionship} onChange={e=>setEditChampionship(e.target.value as any)}><option>LAST PARTICIPANT STANDING</option><option>FINAL CONFIRMATION WORD</option><option>SUDDEN-DEATH TIE-BREAKER</option></select></label>
        </div>
        <div className="card" style={{marginTop:14,padding:14}}><strong>Register participants</strong><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:8,marginTop:8}}>{db.participants.map(p=><label key={p.participantId} style={{display:'flex',gap:8,alignItems:'center',padding:8,border:'1px solid #e2e8f0',borderRadius:8}}><input type="checkbox" checked={editParticipants.includes(p.participantId)} onChange={()=>setEditParticipants(v=>v.includes(p.participantId)?v.filter(x=>x!==p.participantId):[...v,p.participantId])}/><span>{p.displayName}<small style={{display:'block',color:'#64748b'}}>Grade {p.grade}</small></span></label>)}</div></div>
        <div style={{display:'flex',gap:8,marginTop:14}}><button className="btn btn-primary" onClick={saveEdit}>Save Changes</button><button className="btn btn-secondary" onClick={()=>setEditingId(null)}>Cancel</button></div>
      </div>
    </div>}
  </div>;
}

export function LiveCompetitionOverview(){
  const {db}=useApp();
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const live=db.competitions.filter(c=>c.status==='Active'||c.status==='Paused');
  const selected=live.find(c=>c.competitionId===selectedId);
  return <div>
    <h2>Live Competition Scoring</h2>
    {live.length?live.map(c=>{
      const judge=db.users.find(u=>u.userId===c.judgeId);
      return <button type="button" className="card" key={c.competitionId} onClick={()=>setSelectedId(c.competitionId)} style={{width:'100%',textAlign:'left',marginBottom:12,padding:18,cursor:'pointer'}}>
        <h3 style={{margin:'0 0 6px'}}>{c.name}</h3>
        <small>{c.status} • Grade {c.gradeLevel} • {c.participants.length} participants • Judge: {judge?.name||'Unassigned'}</small>
      </button>;
    }):<div className="card" style={{padding:24}}>No live competitions are currently active.</div>}
    {selected&&<div role="dialog" aria-modal="true" style={{position:'fixed',inset:0,zIndex:60,background:'rgba(15,23,42,.55)',display:'grid',placeItems:'center',padding:20}}>
      <div className="card" style={{width:'min(900px,100%)',maxHeight:'90vh',overflowY:'auto',padding:20}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><h3 style={{marginTop:0}}>Live Competition Details</h3><button className="btn btn-secondary" onClick={()=>setSelectedId(null)}>Close</button></div>
        <p><strong>{selected.name}</strong> • {selected.status} • Grade {selected.gradeLevel} • Round {selected.currentRound}</p>
        <p><strong>Elimination rule:</strong> {selected.eliminationPolicy}</p>
        <div className="table-wrap"><table className="table"><thead><tr><th>Participant</th><th>Status</th><th>Correct</th><th>Incorrect</th></tr></thead><tbody>{db.entries.filter(e=>e.competitionId===selected.competitionId).sort((a,b)=>b.correctCount-a.correctCount).map(e=>{const p=db.participants.find(x=>x.participantId===e.participantId);return <tr key={e.participantId}><td>{p?.displayName}</td><td>{e.status}</td><td>{e.correctCount}</td><td>{e.incorrectCount}</td></tr>})}</tbody></table></div>
      </div>
    </div>}
  </div>;
}
