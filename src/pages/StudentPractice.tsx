import {useEffect,useState} from 'react';
import {Link,Route,Routes,useLocation,useNavigate} from 'react-router-dom';
import {Layout} from '../components/Layout';
import {useApp} from '../context/AppContext';
import {uid} from '../services/store';
import {ResultsView} from './RolePages';

function cleanContext(text:string,word:string){
  if(!text)return '';
  const escaped=word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  return text.replace(new RegExp(escaped,'gi'),'this word');
}

function speakWord(word:string){
  if(!('speechSynthesis' in window))return;
  window.speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(word);
  utterance.lang='en-US';
  utterance.rate=.82;
  window.speechSynthesis.speak(utterance);
}

function shuffle<T>(items:T[]):T[]{const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}

export function StudentRoutes(){
  const {db,user,setDB}=useApp();
  const participant=db.participants.find(p=>p.participantId===user?.linkedParticipantId);
  const [grade,setGrade]=useState(participant?.grade||'6');
  const [difficulty,setDifficulty]=useState('Easy');
  const [count,setCount]=useState(5);
  const [started,setStarted]=useState(false);
  const [words,setWords]=useState<any[]>([]);
  const [index,setIndex]=useState(0);
  const [answer,setAnswer]=useState('');
  const [feedback,setFeedback]=useState('');
  const [results,setResults]=useState<any[]>([]);
  const [summary,setSummary]=useState<{correct:number;total:number;missed:any[]}|null>(null);
  const [wordListGrade,setWordListGrade]=useState(participant?.grade||'6');
  const [wordSort,setWordSort]=useState<'spelling'|'difficulty'|'grade'>('spelling');
  const [reviewingMissed,setReviewingMissed]=useState(false);
  const [reviewWordIds,setReviewWordIds]=useState<string[]>([]);
  const navigate=useNavigate();
  const location=useLocation();

  const begin=()=>{
    const practicedIds=new Set(db.practiceSessions.filter(session=>session.participantId===participant?.participantId).flatMap(session=>session.attemptedWords.map(attempt=>attempt.wordId)));
    const pool=reviewWordIds.length
      ?shuffle(db.words.filter(w=>reviewWordIds.includes(w.wordId)))
      :shuffle(db.words.filter(w=>w.isActive&&w.isPracticeWord&&w.difficulty===difficulty&&w.gradeLevel===grade&&!practicedIds.has(w.wordId))).slice(0,count);
    if(!pool.length){alert('You have practiced every available word in this grade and difficulty. Choose another grade or difficulty.');return}
    setWords(pool);setIndex(0);setAnswer('');setFeedback('');setResults([]);setSummary(null);setStarted(true);sessionStorage.setItem('spelling-practice-active','true');
  };

  useEffect(()=>{
    if(started&&words[index]&&!feedback)speakWord(words[index].spelling);
  },[started,index,feedback,words]);

  const submit=(event:any)=>{
    event.preventDefault();
    const word=words[index];
    const correct=answer.trim().toLowerCase()===word.spelling.toLowerCase();
    setResults(previous=>[...previous,{word,correct}]);
    setFeedback(correct?'Correct! Your spelling is approved.':`Incorrect. The correct spelling is ${word.spelling}.`);
  };

  const next=()=>{
    if(index+1<words.length){setIndex(index+1);setAnswer('');setFeedback('');return}
    const finalResults=[...results];
    const missed=finalResults.filter(result=>!result.correct).map(result=>result.word);
    const correctCount=finalResults.filter(result=>result.correct).length;
    setSummary({correct:correctCount,total:finalResults.length,missed});
    if(reviewWordIds.length&&participant){
      const learnedIds=finalResults.filter(result=>result.correct).map(result=>result.word.wordId);
      setDB(d=>({...d,learnedMissedWords:[...(d.learnedMissedWords||[]).filter(x=>!(x.participantId===participant.participantId&&learnedIds.includes(x.wordId))),...learnedIds.map(wordId=>({participantId:participant.participantId,wordId,learnedAt:new Date().toISOString()}))]}));
      setReviewWordIds([]);setReviewingMissed(false);
    }
    if(participant&&finalResults.length){
      setDB(d=>({...d,practiceSessions:[...d.practiceSessions,{sessionId:uid('P'),participantId:participant.participantId,date:new Date().toISOString(),score:Math.round(correctCount/finalResults.length*100),totalWords:finalResults.length,correctAnswers:correctCount,incorrectAnswers:finalResults.length-correctCount,attemptedWords:finalResults.map(result=>({wordId:result.word.wordId,correct:result.correct,timestamp:new Date().toISOString()}))}]}));
    }
    setStarted(false);setFeedback('');sessionStorage.removeItem('spelling-practice-active');
  };

  const sessions=db.practiceSessions.filter(s=>s.participantId===participant?.participantId);
  const correct=sessions.reduce((sum,session)=>sum+session.correctAnswers,0);
  const total=sessions.reduce((sum,session)=>sum+session.totalWords,0);
  const missedWords=[...new Set(sessions.flatMap(session=>session.attemptedWords.filter(attempt=>!attempt.correct).map(attempt=>attempt.wordId)))].map(id=>db.words.find(word=>word.wordId===id)).filter(Boolean);
  const activeMissedWords=missedWords.filter(word=>word&&!db.learnedMissedWords?.some(x=>x.participantId===participant?.participantId&&x.wordId===word.wordId));
  const startMissedReview=()=>{const ids=activeMissedWords.map(word=>word!.wordId);if(!ids.length)return;setReviewWordIds(ids);setReviewingMissed(true);setSummary(null);navigate('/student/practice')};

  useEffect(()=>{if(location.pathname!=='/student/practice'){setStarted(false);setSummary(null);sessionStorage.removeItem('spelling-practice-active')}},[location.pathname]);
  useEffect(()=>{
    if(location.pathname==='/student/practice'&&reviewWordIds.length&&!started&&!summary)begin();
  },[location.pathname,reviewWordIds.length]);

  return <Layout title="Student"><Routes>
    <Route path="dashboard" element={
      <>
        <h1>Welcome, {participant?.displayName}</h1>
        <div className="responsive-grid" style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14}}>
          {[['Practice sessions',sessions.length],['Words practiced',total],['Accuracy',total?Math.round(correct/total*100)+'%':'0%'],['Grade',participant?.grade]].map(([label,value])=>
            <div className="card" style={{padding:20}} key={String(label)}>
              <small>{label}</small>
              <div style={{fontSize:28,fontWeight:900}}>{value}</div>
            </div>
          )}
        </div>
      </>
    }/>
    <Route path="practice" element={<>
      {summary?<div className="card" style={{maxWidth:760,padding:28,margin:'auto'}}>
        <div style={{textAlign:'center'}}><small>PRACTICE COMPLETE</small><h1 style={{fontSize:54,margin:'8px 0',color:'#2563eb'}}>{summary.correct}/{summary.total}</h1><h2 style={{marginTop:0}}>{summary.total?Math.round(summary.correct/summary.total*100):0}% accuracy</h2></div>
        <h3>Words to focus on</h3>
        {summary.missed.length?<div>{summary.missed.map(word=><div className="card" key={word.wordId} style={{padding:14,margin:'8px 0',borderLeft:'4px solid #dc2626'}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><div><strong style={{fontSize:18}}>{word.spelling}</strong><p style={{margin:'5px 0',color:'#64748b'}}>{cleanContext(word.definition,word.spelling)}</p><small>{cleanContext(word.exampleSentence,word.spelling)}</small></div><button className="btn btn-secondary" onClick={()=>speakWord(word.spelling)}>Hear Again</button></div></div>)}</div>:<div style={{padding:16,background:'#dcfce7',color:'#166534',borderRadius:10}}>Excellent work — you did not miss any words in this session.</div>}
        <div style={{display:'flex',gap:10,marginTop:18}}><button className="btn btn-primary" onClick={()=>{setSummary(null);setStarted(false);setReviewWordIds([])}}>Practice Again</button><Link className="btn btn-secondary" to="/student/missed" style={{textDecoration:'none'}}>Review Missed Words</Link></div>
      </div>:started&&words.length?<div className="card" style={{maxWidth:700,padding:24,margin:'auto'}}>
        <small>Question {index+1} of {words.length}</small><h2>Listen and spell the word</h2>
        <button type="button" className="btn btn-primary" onClick={()=>speakWord(words[index].spelling)} style={{display:'flex',alignItems:'center',gap:8}}><span aria-hidden="true">🔊</span> Play pronunciation</button>
        <div style={{background:'#f8fafc',borderRadius:10,padding:14,margin:'16px 0'}}><strong>Definition</strong><p style={{color:'#475569',margin:'6px 0'}}>{cleanContext(words[index].definition,words[index].spelling)}</p><strong>Example</strong><p style={{color:'#475569',margin:'6px 0'}}>{cleanContext(words[index].exampleSentence,words[index].spelling)}</p></div>
        {feedback?<><div style={{padding:14,borderRadius:10,background:results.at(-1)?.correct?'#dcfce7':'#fee2e2',color:results.at(-1)?.correct?'#166534':'#991b1b'}}>{feedback}</div><button className="btn btn-primary" style={{marginTop:16}} onClick={next}>{index+1>=words.length?'Finish Session':'Next Word'}</button></>:<form onSubmit={submit}><label className="label" htmlFor="practice-answer">Your spelling</label><input id="practice-answer" className="input" value={answer} onChange={event=>setAnswer(event.target.value)} autoComplete="off" required/><button className="btn btn-primary" style={{marginTop:14}}>Submit Answer</button></form>}
      </div>:<div className="card" style={{maxWidth:600,padding:24}}>
        <h2>Start a practice session</h2><label className="label">Grade</label><select className="input" value={grade} onChange={event=>setGrade(event.target.value)}>{[1,2,3,4,5,6,7,8,'Highschool'].map(value=><option key={value} value={String(value)}>{value==='Highschool'?'Grade Highschool':`Grade ${value}`}</option>)}</select><label className="label" style={{marginTop:12}}>Difficulty</label><select className="input" value={difficulty} onChange={event=>setDifficulty(event.target.value)}><option>Easy</option><option>Medium</option><option>Hard</option></select><label className="label" style={{marginTop:12}}>Number of words</label><select className="input" value={count} onChange={event=>setCount(+event.target.value)}><option>5</option><option>10</option><option>15</option></select><button className="btn btn-primary" style={{marginTop:18}} onClick={begin}>Begin Practice</button>
      </div>}
    </>}/>
    <Route path="progress" element={<><h2>My Progress</h2>{sessions.map(session=><div className="card" key={session.sessionId} style={{padding:16,margin:'10px 0',display:'flex',justifyContent:'space-between'}}><span>{new Date(session.date).toLocaleDateString()}</span><strong>{session.correctAnswers}/{session.totalWords} correct • {session.score}%</strong></div>)}</>}/>
    <Route path="missed" element={
      <>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><h2 style={{marginTop:0}}>Missed Words</h2>{missedWords.length?<button className="btn btn-primary" onClick={startMissedReview}>Review Missed Words</button>:null}</div>
        {reviewingMissed&&missedWords.length?<div className="card" style={{padding:20,marginBottom:16}}><h3>Review and mark as learned</h3>{missedWords.map(word=>word&&<div key={word.wordId} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 0',borderBottom:'1px solid #edf2f7'}}><div><strong>{word.spelling}</strong><p style={{margin:'4px 0',color:'#64748b'}}>{cleanContext(word.definition,word.spelling)}</p></div><button className="btn btn-secondary" onClick={()=>setDB(d=>({...d,learnedMissedWords:[...(d.learnedMissedWords||[]).filter(x=>!(x.participantId===participant?.participantId&&x.wordId===word.wordId)),{participantId:participant!.participantId,wordId:word.wordId,learnedAt:new Date().toISOString()}]}))}>Mark Learned</button></div>)}<button className="btn btn-secondary" style={{marginTop:14}} onClick={()=>setReviewingMissed(false)}>Close Review</button></div>:null}
        {missedWords.filter(word=>word&&!db.learnedMissedWords?.some(x=>x.participantId===participant?.participantId&&x.wordId===word.wordId)).map(word=>word&&<div className="card" key={word.wordId} style={{padding:16,margin:'10px 0'}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><div><strong>{word.spelling}</strong><p>{cleanContext(word.definition,word.spelling)}</p><small>{cleanContext(word.exampleSentence,word.spelling)}</small></div><button className="btn btn-secondary" onClick={()=>speakWord(word.spelling)}>Hear Again</button></div></div>)}
        {!missedWords.filter(word=>word&&!db.learnedMissedWords?.some(x=>x.participantId===participant?.participantId&&x.wordId===word.wordId)).length?<div className="card" style={{padding:16}}>No active missed words.</div>:null}
        <details style={{marginTop:22}}><summary style={{cursor:'pointer',fontWeight:800,padding:'12px 0'}}>Past Missed Words</summary>{db.learnedMissedWords?.filter(x=>x.participantId===participant?.participantId).map(item=>{const word=db.words.find(w=>w.wordId===item.wordId);return word?<div className="card" key={item.wordId} style={{padding:14,margin:'8px 0',opacity:.75}}><strong>{word.spelling}</strong><small style={{float:'right'}}>Learned {new Date(item.learnedAt).toLocaleDateString()}</small></div>:null})}</details>
      </>
    }/>
    <Route path="words" element={
      <>
        <h2>Spelling Word List</h2>
        <div className="card" style={{padding:16,marginBottom:14,display:'flex',gap:12,flexWrap:'wrap'}}>
          <label><strong>Grade</strong><select className="input" value={wordListGrade} onChange={event=>setWordListGrade(event.target.value)}><option value="All">All grades</option>{[1,2,3,4,5,6,7,8,'Highschool'].map(grade=><option key={grade} value={String(grade)}>{grade==='Highschool'?'Grade Highschool':`Grade ${grade}`}</option>)}</select></label>
          <label><strong>Sort by</strong><select className="input" value={wordSort} onChange={event=>setWordSort(event.target.value as any)}><option value="spelling">Spelling (A–Z)</option><option value="difficulty">Difficulty</option>{wordListGrade==='All'?<option value="grade">Grade</option>:null}</select></label>
        </div>
        <div className="card table-wrap"><table className="table"><thead><tr><th>Spelling</th><th>Grade</th><th>Difficulty</th><th>Pronunciation</th></tr></thead><tbody>{db.words.filter(word=>word.isPracticeWord&&word.isActive&&(wordListGrade==='All'||word.gradeLevel===wordListGrade)).sort((a,b)=>wordSort==='spelling'?a.spelling.localeCompare(b.spelling):wordSort==='difficulty'?['Easy','Medium','Hard'].indexOf(a.difficulty)-['Easy','Medium','Hard'].indexOf(b.difficulty)||a.spelling.localeCompare(b.spelling):Number(a.gradeLevel)-Number(b.gradeLevel)||a.spelling.localeCompare(b.spelling)).map(word=><tr key={word.wordId}><td><strong>{word.spelling}</strong></td><td>{word.gradeLevel}</td><td>{word.difficulty}</td><td><button className="btn btn-secondary" onClick={()=>speakWord(word.spelling)}>Hear</button></td></tr>)}</tbody></table></div>
      </>
    }/>
    <Route path="competitions" element={<><h2>My Competitions</h2>{db.competitions.filter(c=>c.participants.includes(participant?.participantId||'')).map(c=>{const entry=db.entries.find(e=>e.competitionId===c.competitionId&&e.participantId===participant?.participantId);return <div className="card" key={c.competitionId} style={{padding:18}}><h3>{c.name}</h3><p>{c.status} • Round {c.currentRound} • {entry?.status}</p></div>})}</>}/>
    <Route path="results" element={<ResultsView/>}/>
  </Routes></Layout>;
}
