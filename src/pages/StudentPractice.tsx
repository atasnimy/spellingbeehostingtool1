import {useEffect,useState} from 'react';
import {Link,Route,Routes} from 'react-router-dom';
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

export function StudentRoutes(){
  const {db,user,setDB}=useApp();
  const participant=db.participants.find(p=>p.participantId===user?.linkedParticipantId);
  const [grade,setGrade]=useState('6');
  const [difficulty,setDifficulty]=useState('Easy');
  const [count,setCount]=useState(5);
  const [started,setStarted]=useState(false);
  const [words,setWords]=useState<any[]>([]);
  const [index,setIndex]=useState(0);
  const [answer,setAnswer]=useState('');
  const [feedback,setFeedback]=useState('');
  const [results,setResults]=useState<any[]>([]);
  const [summary,setSummary]=useState<{correct:number;total:number;missed:any[]}|null>(null);

  const begin=()=>{
    const pool=db.words.filter(w=>w.isActive&&w.isPracticeWord&&w.difficulty===difficulty&&w.gradeLevel===grade).slice(0,count);
    if(!pool.length){alert('No matching practice words are available. Try another grade or difficulty.');return}
    setWords(pool);setIndex(0);setAnswer('');setFeedback('');setResults([]);setSummary(null);setStarted(true);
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
    if(participant&&finalResults.length){
      setDB(d=>({...d,practiceSessions:[...d.practiceSessions,{sessionId:uid('P'),participantId:participant.participantId,date:new Date().toISOString(),score:Math.round(correctCount/finalResults.length*100),totalWords:finalResults.length,correctAnswers:correctCount,incorrectAnswers:finalResults.length-correctCount,attemptedWords:finalResults.map(result=>({wordId:result.word.wordId,correct:result.correct,timestamp:new Date().toISOString()}))}]}));
    }
    setStarted(false);setFeedback('');
  };

  const sessions=db.practiceSessions.filter(s=>s.participantId===participant?.participantId);
  const correct=sessions.reduce((sum,session)=>sum+session.correctAnswers,0);
  const total=sessions.reduce((sum,session)=>sum+session.totalWords,0);
  const missedWords=[...new Set(sessions.flatMap(session=>session.attemptedWords.filter(attempt=>!attempt.correct).map(attempt=>attempt.wordId)))].map(id=>db.words.find(word=>word.wordId===id)).filter(Boolean);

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
        <div style={{display:'flex',gap:10,marginTop:18}}><button className="btn btn-primary" onClick={()=>{setSummary(null);begin()}}>Practice Again</button><Link className="btn btn-secondary" to="/student/missed" style={{textDecoration:'none'}}>Review Missed Words</Link></div>
      </div>:started&&words.length?<div className="card" style={{maxWidth:700,padding:24,margin:'auto'}}>
        <small>Question {index+1} of {words.length}</small><h2>Listen and spell the word</h2>
        <button type="button" className="btn btn-primary" onClick={()=>speakWord(words[index].spelling)} style={{display:'flex',alignItems:'center',gap:8}}><span aria-hidden="true">🔊</span> Play pronunciation</button>
        <div style={{background:'#f8fafc',borderRadius:10,padding:14,margin:'16px 0'}}><strong>Definition</strong><p style={{color:'#475569',margin:'6px 0'}}>{cleanContext(words[index].definition,words[index].spelling)}</p><strong>Example</strong><p style={{color:'#475569',margin:'6px 0'}}>{cleanContext(words[index].exampleSentence,words[index].spelling)}</p></div>
        {feedback?<><div style={{padding:14,borderRadius:10,background:results.at(-1)?.correct?'#dcfce7':'#fee2e2',color:results.at(-1)?.correct?'#166534':'#991b1b'}}>{feedback}</div><button className="btn btn-primary" style={{marginTop:16}} onClick={next}>{index+1>=words.length?'Finish Session':'Next Word'}</button></>:<form onSubmit={submit}><label className="label" htmlFor="practice-answer">Your spelling</label><input id="practice-answer" className="input" value={answer} onChange={event=>setAnswer(event.target.value)} autoComplete="off" required/><button className="btn btn-primary" style={{marginTop:14}}>Submit Answer</button></form>}
      </div>:<div className="card" style={{maxWidth:600,padding:24}}>
        <h2>Start a practice session</h2><label className="label">Grade</label><select className="input" value={grade} onChange={event=>setGrade(event.target.value)}>{[5,6,7,8,9].map(value=><option key={value}>{value}</option>)}</select><label className="label" style={{marginTop:12}}>Difficulty</label><select className="input" value={difficulty} onChange={event=>setDifficulty(event.target.value)}><option>Easy</option><option>Medium</option><option>Hard</option></select><label className="label" style={{marginTop:12}}>Number of words</label><select className="input" value={count} onChange={event=>setCount(+event.target.value)}><option>5</option><option>10</option><option>15</option></select><button className="btn btn-primary" style={{marginTop:18}} onClick={begin}>Begin Practice</button>
      </div>}
    </>}/>
    <Route path="progress" element={<><h2>My Progress</h2>{sessions.map(session=><div className="card" key={session.sessionId} style={{padding:16,margin:'10px 0',display:'flex',justifyContent:'space-between'}}><span>{new Date(session.date).toLocaleDateString()}</span><strong>{session.correctAnswers}/{session.totalWords} correct • {session.score}%</strong></div>)}</>}/>
    <Route path="missed" element={<><h2>Missed Words</h2>{missedWords.length?missedWords.map(word=>word&&<div className="card" key={word.wordId} style={{padding:16,margin:'10px 0'}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><div><strong>{word.spelling}</strong><p>{cleanContext(word.definition,word.spelling)}</p><small>{cleanContext(word.exampleSentence,word.spelling)}</small></div><button className="btn btn-secondary" onClick={()=>speakWord(word.spelling)}>Hear Again</button></div></div>):<div className="card" style={{padding:16}}>No missed words yet.</div>}</>}/>
    <Route path="competitions" element={<><h2>My Competitions</h2>{db.competitions.filter(c=>c.participants.includes(participant?.participantId||'')).map(c=>{const entry=db.entries.find(e=>e.competitionId===c.competitionId&&e.participantId===participant?.participantId);return <div className="card" key={c.competitionId} style={{padding:18}}><h3>{c.name}</h3><p>{c.status} • Round {c.currentRound} • {entry?.status}</p></div>})}</>}/>
    <Route path="results" element={<ResultsView/>}/>
  </Routes></Layout>;
}
