import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import "./App.css";

const API_BASE =
  import.meta.env.VITE_API_BASE || "http://127.0.0.1:5000";
const FOCUS_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;

function Timer() {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [newSubject, setNewSubject] = useState("");

  const [timeLeft, setTimeLeft] = useState(() => {
    const saved = localStorage.getItem("timeLeft");
    return saved ? Number(saved) : FOCUS_TIME;
  });

  const [isRunning, setIsRunning] = useState(() => {
    return localStorage.getItem("isRunning") === "true";
  });

  const [mode, setMode] = useState(() => {
    return localStorage.getItem("mode") || "focus";
  });

  async function loadSubjects() {
    const response = await fetch(`${API_BASE}/subjects`);
    const data = await response.json();
    setSubjects(data);

    if (data.length > 0 && selectedSubjectId === "") {
      setSelectedSubjectId(String(data[0].id));
    }
  }

  useEffect(() => {
    loadSubjects();
  }, []);

  useEffect(() => {
    localStorage.setItem("timeLeft", String(timeLeft));
    localStorage.setItem("isRunning", String(isRunning));
    localStorage.setItem("mode", mode);
  }, [timeLeft, isRunning, mode]);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finishTimer();
          return 0;
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, mode, selectedSubjectId]);

  async function finishTimer() {
    if (mode === "focus") {
      await fetch(`${API_BASE}/sessions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject_id: Number(selectedSubjectId),
          duration: 25,
        }),
      });

      alert("Focus session completed! Break time starts now.");
      setMode("break");
      setTimeLeft(BREAK_TIME);
      setIsRunning(true);
    } else {
      alert("Break finished! Ready for another focus session?");
      setMode("focus");
      setTimeLeft(FOCUS_TIME);
      setIsRunning(false);
    }
  }

  async function addSubject(event) {
    event.preventDefault();

    if (newSubject.trim() === "") {
      return;
    }

    const response = await fetch(`${API_BASE}/subjects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: newSubject }),
    });

    const subject = await response.json();

    setSubjects([...subjects, subject]);
    setSelectedSubjectId(String(subject.id));
    setNewSubject("");
  }

  async function deleteSubject(id) {
    await fetch(`${API_BASE}/subjects/${id}`, {
      method: "DELETE",
    });

    const nextSubjects = subjects.filter((subject) => subject.id !== id);
    setSubjects(nextSubjects);

    if (String(id) === selectedSubjectId && nextSubjects.length > 0) {
      setSelectedSubjectId(String(nextSubjects[0].id));
    }
  }

  function startTimer() {
    if (!selectedSubjectId) {
      alert("Please select a subject first.");
      return;
    }

    setIsRunning(true);
  }

  function pauseTimer() {
    setIsRunning(false);
  }

  function resetTimer() {
    setIsRunning(false);
    setMode("focus");
    setTimeLeft(FOCUS_TIME);
  }

  const minutes = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const seconds = String(timeLeft % 60).padStart(2, "0");

  const totalTime = mode === "focus" ? FOCUS_TIME : BREAK_TIME;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;

  return (
    <main className="page">
      <h1>Focus Timer</h1>

      <section className={`timer-card ${mode === "break" ? "break" : ""}`}>
        <p className="mode">{mode === "focus" ? "Focus Time" : "Break Time"}</p>

        <div className="timer-circle">
          <div
            className="progress"
            style={{
              background: `conic-gradient(#5b7cfa ${progress}%, #e5e7eb ${progress}%)`,
            }}
          >
            <div className="timer-inner">
              {minutes}:{seconds}
            </div>
          </div>
        </div>

        <select
          value={selectedSubjectId}
          onChange={(event) => setSelectedSubjectId(event.target.value)}
          disabled={isRunning || mode === "break"}
        >
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>

        <div className="buttons">
          {!isRunning ? (
            <button onClick={startTimer}>Start</button>
          ) : (
            <button onClick={pauseTimer}>Pause</button>
          )}
          <button onClick={resetTimer}>Reset</button>
        </div>
      </section>

      <section className="subject-card">
        <h2>Subjects</h2>

        <form onSubmit={addSubject}>
          <input
            value={newSubject}
            onChange={(event) => setNewSubject(event.target.value)}
            placeholder="Add subject..."
          />
          <button>Add</button>
        </form>

        <ul>
          {subjects.map((subject) => (
            <li key={subject.id}>
              <span>{subject.name}</span>
              <button onClick={() => deleteSubject(subject.id)}>Delete</button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function History() {
  const [subjects, setSubjects] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [range, setRange] = useState("all");

  async function loadSubjects() {
    const response = await fetch(`${API_BASE}/subjects`);
    const data = await response.json();
    setSubjects(data);
  }

  async function loadSessions() {
    let url = `${API_BASE}/sessions?range=${range}`;

    if (subjectId) {
      url = `${url}&subject_id=${subjectId}`;
    }

    const response = await fetch(url);
    const data = await response.json();
    setSessions(data);
  }

  useEffect(() => {
    loadSubjects();
  }, []);

  useEffect(() => {
    loadSessions();
  }, [subjectId, range]);

  async function deleteSession(id) {
    await fetch(`${API_BASE}/sessions/${id}`, {
      method: "DELETE",
    });

    setSessions(sessions.filter((session) => session.id !== id));
  }

  return (
    <main className="page">
      <h1>History</h1>

      <div className="filters">
        <select
          value={subjectId}
          onChange={(event) => setSubjectId(event.target.value)}
        >
          <option value="">All subjects</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>

        <select value={range} onChange={(event) => setRange(event.target.value)}>
          <option value="all">All</option>
          <option value="week">This week</option>
          <option value="month">This month</option>
        </select>
      </div>

      <section className="history-list">
        {sessions.length === 0 ? (
          <p>No sessions yet.</p>
        ) : (
          sessions.map((session) => (
            <div className="history-item" key={session.id}>
              <div>
                <h3>{session.subject_name}</h3>
                <p>{session.duration} minutes</p>
                <p>{new Date(session.created_at).toLocaleString()}</p>
              </div>

              <button onClick={() => deleteSession(session.id)}>Delete</button>
            </div>
          ))
        )}
      </section>
    </main>
  );
}

function Dashboard() {
  const [stats, setStats] = useState(null);

  async function loadStats() {
    const response = await fetch(`${API_BASE}/stats`);
    const data = await response.json();
    setStats(data);
  }

  useEffect(() => {
    loadStats();
  }, []);

  if (!stats) {
    return <h2 className="loading">Loading...</h2>;
  }

  const weekdayData = Object.keys(stats.by_weekday).map((day) => ({
    name: day,
    minutes: stats.by_weekday[day],
  }));

  return (
    <main className="page">
      <h1>Dashboard</h1>

      <section className="stats-grid">
        <div className="stat-card">
          <p>Streak</p>
          <h2>{stats.streak} days</h2>
        </div>

        <div className="stat-card">
          <p>Total Focus</p>
          <h2>{stats.total_hours} h</h2>
        </div>

        <div className="stat-card">
          <p>This Week</p>
          <h2>{stats.sessions_this_week} sessions</h2>
        </div>
      </section>

      <section className="chart-card">
        <h2>Focus by Subject</h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={stats.by_subject}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="minutes" fill="#5b7cfa" />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section className="chart-card">
        <h2>Weekly Pattern</h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={weekdayData}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="minutes" fill="#22c55e" />
          </BarChart>
        </ResponsiveContainer>
      </section>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <nav className="nav">
        <Link to="/">Timer</Link>
        <Link to="/history">History</Link>
        <Link to="/dashboard">Dashboard</Link>
      </nav>

      <Routes>
        <Route path="/" element={<Timer />} />
        <Route path="/history" element={<History />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;