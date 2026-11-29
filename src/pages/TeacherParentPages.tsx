import { Routes, Route } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { ResultsView } from './RolePages';
import { useState } from 'react';
import { WordBankPage } from './WordBankPage';

export function TeacherRoutes() {
	const { db, user } = useApp();
	const ids = db.teacherLinks
		.filter(l => l.teacherUserId === user?.userId)
		.map(l => l.participantId);
	const students = db.participants.filter(p => ids.includes(p.participantId));
	const [selectedStudent, setSelectedStudent] = useState<string | undefined>(
		undefined
	);
	const [historyStartDate, setHistoryStartDate] = useState('');
	const [historyEndDate, setHistoryEndDate] = useState('');
	const [minimumScore, setMinimumScore] = useState('0');

	const resetTeacherHistoryFilters = () => {
		setHistoryStartDate('');
		setHistoryEndDate('');
		setMinimumScore('0');
	};

	const stats = (id: string) => {
		const ss = db.practiceSessions.filter(s => s.participantId === id);
		const total = ss.reduce((n, s) => n + s.totalWords, 0);
		const correct = ss.reduce((n, s) => n + s.correctAnswers, 0);
		return { sessions: ss.length, accuracy: total ? Math.round((correct / total) * 100) : 0 };
	};

	const selectedStudentId = selectedStudent || students[0]?.participantId;
	const filteredTeacherHistory = db.practiceSessions
		.filter(session => session.participantId === selectedStudentId)
		.filter(session => {
			const sessionDate = new Date(session.date);
			const sessionOnlyDate = new Date(
				sessionDate.getFullYear(),
				sessionDate.getMonth(),
				sessionDate.getDate()
			);
			const start = historyStartDate ? new Date(`${historyStartDate}T00:00:00`) : null;
			const end = historyEndDate ? new Date(`${historyEndDate}T23:59:59`) : null;
			const meetsDateRange = (!start || sessionOnlyDate >= start) && (!end || sessionOnlyDate <= end);
			const meetsScore = session.score >= (Number(minimumScore) || 0);
			return meetsDateRange && meetsScore;
		})
		.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

	return (
		<Layout title="Teacher">
			<Routes>
				<Route
					path="dashboard"
					element={
						<>
							<h1>Teacher Overview</h1>
							<div
								className="responsive-grid"
								style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}
							>
								{[
									['Assigned students', students.length],
									['Practice sessions', db.practiceSessions.filter(s => ids.includes(s.participantId)).length],
									[
										'Average accuracy',
										Math.round(
											students.reduce((n, p) => n + stats(p.participantId).accuracy, 0) /
												Math.max(students.length, 1)
										) + '%'
									]
								].map(([n, v]) => (
									<div className="card" style={{ padding: 20 }} key={String(n)}>
										<small>{n}</small>
										<div style={{ fontSize: 30, fontWeight: 900 }}>{v as any}</div>
									</div>
								))}
							</div>
						</>
					}
				/>
				<Route
					path="students"
					element={
						<div className="card table-wrap">
							<table className="table">
								<thead>
									<tr>
										<th>Student</th>
										<th>ID</th>
										<th>Grade</th>
										<th>Sessions</th>
										<th>Accuracy</th>
									</tr>
								</thead>
								<tbody>
									{students.map(p => {
										const s = stats(p.participantId);
										return (
											<tr key={p.participantId}>
												<td>{p.displayName}</td>
												<td>{p.participantId}</td>
												<td>{p.grade}</td>
												<td>{s.sessions}</td>
												<td>{s.accuracy}%</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
					}
				/>
				<Route
					path="progress"
					element={
						<>
							<h2>Student Progress</h2>
							{students.map(p => {
								const s = stats(p.participantId);
								return (
									<div className="card" key={p.participantId} style={{ padding: 16, margin: '10px 0' }}>
										<strong>{p.displayName}</strong>
										<span style={{ float: 'right' }}>{s.accuracy}% accuracy</span>
									</div>
								);
							})}
						</>
					}
				/>
				<Route
					path="history"
					element={
						<>
							<h2>Practice History</h2>
							<label className="label">Choose a student</label>
							<select
								className="input"
								style={{ maxWidth: 300, marginBottom: 16 }}
								value={selectedStudent || students[0]?.participantId || ''}
								onChange={event => setSelectedStudent(event.target.value)}
							>
								{students.map(student => (
									<option key={student.participantId} value={student.participantId}>
										{student.displayName}
									</option>
								))}
							</select>
							<div
								className="card"
								style={{
									display: 'grid',
									gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))',
									gap: 10,
									padding: 14,
									marginBottom: 14
								}}
							>
								<div>
									<label className="label">Start date</label>
									<input
										className="input"
										type="date"
										value={historyStartDate}
										onChange={event => setHistoryStartDate(event.target.value)}
									/>
								</div>
								<div>
									<label className="label">End date</label>
									<input
										className="input"
										type="date"
										value={historyEndDate}
										onChange={event => setHistoryEndDate(event.target.value)}
									/>
								</div>
								<div>
									<label className="label">Minimum score (%)</label>
									<input
										className="input"
										type="number"
										min={0}
										max={100}
										value={minimumScore}
										onChange={event => setMinimumScore(String(Math.max(0, Math.min(100, Number(event.target.value) || 0))))}
									/>
								</div>
								<div style={{ display: 'flex', alignItems: 'end' }}>
									<button
										type="button"
										className="btn btn-secondary"
										onClick={resetTeacherHistoryFilters}
										style={{ width: '100%' }}
									>
										Reset Filters
									</button>
								</div>
							</div>
							{!filteredTeacherHistory.length ? (
								<div className="card" style={{ padding: 16 }}>
									No practice sessions match the selected filters.
								</div>
							) : null}
							{filteredTeacherHistory.map(session => (
									<div className="card" key={session.sessionId} style={{ padding: 18, margin: '12px 0' }}>
										<div
											style={{
												display: 'flex',
												justifyContent: 'space-between',
												gap: 12,
												flexWrap: 'wrap'
											}}
										>
											<strong>{new Date(session.date).toLocaleString()}</strong>
											<strong>
												{session.correctAnswers}/{session.totalWords} correct • {session.score}%
											</strong>
										</div>
										<div
											style={{
												display: 'grid',
												gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))',
												gap: 8,
												marginTop: 14
											}}
										>
											{session.attemptedWords.map((attempt, index) => {
												const word = db.words.find(w => w.wordId === attempt.wordId);
												return word ? (
													<div
														key={`${session.sessionId}-${attempt.wordId}-${index}`}
														style={{
															padding: '10px 12px',
															borderRadius: 8,
															background: attempt.correct ? '#dcfce7' : '#fee2e2',
															color: attempt.correct ? '#166534' : '#991b1b',
															border: `1px solid ${attempt.correct ? '#86efac' : '#fecaca'}`
														}}
													>
														<strong>{word.spelling}</strong>
														<div style={{ fontSize: 12, marginTop: 4 }}>
															{attempt.correct ? 'Correct' : 'Incorrect'}
														</div>
													</div>
												) : null;
											})}
										</div>
									</div>
								))}
						</>
					}
				/>
				<Route path="results" element={<ResultsView />} />
				<Route
					path="reports"
					element={<div className="card" style={{ padding: 20 }}>Assigned student report: {students.map(p => p.displayName).join(', ')}</div>}
				/>
				<Route path="words" element={<WordBankPage />} />
				<Route path="word-bank" element={<WordBankPage />} />
			</Routes>
		</Layout>
	);
}

export function ParentRoutes() {
	const { db, user } = useApp();
	const ids = db.links.filter(l => l.parentUserId === user?.userId).map(l => l.participantId);
	const children = db.participants.filter(p => ids.includes(p.participantId));
	const [selectedChild, setSelectedChild] = useState<string | undefined>(undefined);

	const stats = (id: string) => {
		const ss = db.practiceSessions.filter(s => s.participantId === id);
		const total = ss.reduce((n, s) => n + s.totalWords, 0);
		const correct = ss.reduce((n, s) => n + s.correctAnswers, 0);
		return { sessions: ss.length, accuracy: total ? Math.round((correct / total) * 100) : 0 };
	};

	return (
		<Layout title="Parent">
			<Routes>
				<Route
					path="dashboard"
					element={
						<>
							<h1>Parent Overview</h1>
							<div
								className="responsive-grid"
								style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}
							>
								{[
									['Linked children', children.length],
									['Practice sessions', children.reduce((n, p) => n + stats(p.participantId).sessions, 0)],
									[
										'Average progress',
										Math.round(
											children.reduce((n, p) => n + stats(p.participantId).accuracy, 0) /
												Math.max(children.length, 1)
										) + '%'
									]
								].map(([n, v]) => (
									<div className="card" style={{ padding: 20 }} key={String(n)}>
										<small>{n}</small>
										<div style={{ fontSize: 30, fontWeight: 900 }}>{v as any}</div>
									</div>
								))}
							</div>
						</>
					}
				/>
				<Route
					path="children"
					element={
						<div
							className="responsive-grid"
							style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 14 }}
						>
							{children.map(p => {
								const s = stats(p.participantId);
								return (
									<div className="card" key={p.participantId} style={{ padding: 20 }}>
										<h3>{p.displayName}</h3>
										<p>
											Grade {p.grade} • {s.sessions} sessions • {s.accuracy}% accuracy
										</p>
									</div>
								);
							})}
						</div>
					}
				/>
				<Route
					path="progress"
					element={
						<>
							{children.map(p => {
								const s = stats(p.participantId);
								return (
									<div className="card" key={p.participantId} style={{ padding: 16, margin: '10px 0' }}>
										<strong>{p.displayName}</strong>
										<p>
											{s.accuracy}% accuracy across {s.sessions} practice sessions
										</p>
									</div>
								);
							})}
						</>
					}
				/>
				<Route
					path="history"
					element={
						<>
							<h2>Practice History</h2>
							<label className="label">Choose a child</label>
							<select
								className="input"
								style={{ maxWidth: 300, marginBottom: 16 }}
								value={selectedChild || children[0]?.participantId || ''}
								onChange={event => setSelectedChild(event.target.value)}
							>
								{children.map(child => (
									<option key={child.participantId} value={child.participantId}>
										{child.displayName}
									</option>
								))}
							</select>
							{db.practiceSessions
								.filter(session => session.participantId === (selectedChild || children[0]?.participantId))
								.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
								.map(session => (
									<div className="card" key={session.sessionId} style={{ padding: 18, margin: '12px 0' }}>
										<div
											style={{
												display: 'flex',
												justifyContent: 'space-between',
												gap: 12,
												flexWrap: 'wrap'
											}}
										>
											<strong>{new Date(session.date).toLocaleString()}</strong>
											<strong>
												{session.correctAnswers}/{session.totalWords} correct • {session.score}%
											</strong>
										</div>
										<div
											style={{
												display: 'grid',
												gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))',
												gap: 8,
												marginTop: 14
											}}
										>
											{session.attemptedWords.map((attempt, index) => {
												const word = db.words.find(w => w.wordId === attempt.wordId);
												return word ? (
													<div
														key={`${session.sessionId}-${attempt.wordId}-${index}`}
														style={{
															padding: '10px 12px',
															borderRadius: 8,
															background: attempt.correct ? '#dcfce7' : '#fee2e2',
															color: attempt.correct ? '#166534' : '#991b1b',
															border: `1px solid ${attempt.correct ? '#86efac' : '#fecaca'}`
														}}
													>
														<strong>{word.spelling}</strong>
														<div style={{ fontSize: 12, marginTop: 4 }}>
															{attempt.correct ? 'Correct' : 'Incorrect'}
														</div>
													</div>
												) : null;
											})}
										</div>
									</div>
								))}
						</>
					}
				/>
				<Route path="results" element={<ResultsView />} />
				<Route path="words" element={<WordBankPage />} />
				<Route path="word-bank" element={<WordBankPage />} />
			</Routes>
		</Layout>
	);
}
