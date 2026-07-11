import { useState, useRef } from "react";
import ResultCard from "./components/ResultCard.jsx";

// In production (Vercel), set VITE_API_URL to your deployed backend,
// e.g. https://sift-backend.onrender.com — no trailing slash.
// Left blank, requests go to a relative "/api/..." path, which the
// local dev server (vite.config.js) proxies to localhost:5000.
const API_BASE = import.meta.env.VITE_API_URL || "";

const SAMPLE_JD = `Job Title: Backend Software Engineer (Python)

We are looking for a Backend Software Engineer with 3+ years of experience
to join our platform team. You will design and build scalable APIs and
help modernize our infrastructure.

Requirements:
- Strong proficiency in Python and SQL
- Experience with Flask or Django and building REST APIs
- Hands-on experience with PostgreSQL and Redis
- Familiarity with Docker and CI/CD pipelines
- Experience with AWS or another cloud provider
- Solid understanding of Git and Agile/Scrum workflows
- Bachelor's Degree in Computer Science or related field`;

export default function App() {
  const [jdText, setJdText] = useState("");
  const [files, setFiles] = useState([]);
  const [results, setResults] = useState(null);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  function handleFileChange(e) {
    const incoming = Array.from(e.target.files || []);
    setFiles((prev) => {
      const existingNames = new Set(prev.map((f) => f.name));
      const merged = [...prev, ...incoming.filter((f) => !existingNames.has(f.name))];
      return merged;
    });
  }

  function removeFile(name) {
    setFiles((prev) => prev.filter((f) => f.name !== name));
  }

  function handleDrop(e) {
    e.preventDefault();
    const incoming = Array.from(e.dataTransfer.files || []);
    setFiles((prev) => {
      const existingNames = new Set(prev.map((f) => f.name));
      const merged = [...prev, ...incoming.filter((f) => !existingNames.has(f.name))];
      return merged;
    });
  }

  async function handleSubmit() {
    setErrorMsg("");
    if (!jdText.trim()) {
      setErrorMsg("Add a job description before screening.");
      return;
    }
    if (files.length === 0) {
      setErrorMsg("Upload at least one resume (PDF, DOCX, or TXT).");
      return;
    }

    const formData = new FormData();
    formData.append("jd_text", jdText);
    files.forEach((f) => formData.append("resumes", f));

    setLoading(true);
    setResults(null);
    try {
      const res = await fetch(`${API_BASE}/api/score`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Something went wrong while screening.");
      } else {
        setResults(data.results);
        setErrors(data.errors || []);
      }
    } catch (err) {
      setErrorMsg("Could not reach the screening service. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }

  function loadSample() {
    setJdText(SAMPLE_JD);
  }

  function reset() {
    setJdText("");
    setFiles([]);
    setResults(null);
    setErrors([]);
    setErrorMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="page">
      <header className="masthead">
        <div className="masthead__mark">SIFT</div>
        <p className="masthead__tag">Resume screening, sorted by fit — not by keyword luck.</p>
      </header>

      <main className="layout">
        <section className="panel intake">
          <div className="panel__eyebrow">01 — Job Description</div>
          <textarea
            className="jd-input"
            placeholder="Paste the job description here…"
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            rows={10}
          />
          <button className="link-btn" onClick={loadSample} type="button">
            Use sample job description
          </button>

          <div className="panel__eyebrow panel__eyebrow--spaced">02 — Resumes</div>
          <div
            className="dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <p className="dropzone__title">Drop resumes here, or click to browse</p>
            <p className="dropzone__hint">PDF, DOCX, or TXT — multiple files supported</p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.txt"
              onChange={handleFileChange}
              hidden
            />
          </div>

          {files.length > 0 && (
            <ul className="file-list">
              {files.map((f) => (
                <li key={f.name} className="file-list__item">
                  <span>{f.name}</span>
                  <button
                    type="button"
                    className="file-list__remove"
                    onClick={() => removeFile(f.name)}
                    aria-label={`Remove ${f.name}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}

          {errorMsg && <div className="alert">{errorMsg}</div>}

          <div className="panel__actions">
            <button className="btn btn--primary" onClick={handleSubmit} disabled={loading}>
              {loading ? "Screening…" : "Screen candidates"}
            </button>
            <button className="btn btn--ghost" onClick={reset} type="button">
              Reset
            </button>
          </div>
        </section>

        <section className="panel results">
          <div className="panel__eyebrow">03 — Ranked candidates</div>

          {!results && !loading && (
            <div className="empty-state">
              <p>Ranked results will appear here once you screen candidates.</p>
            </div>
          )}

          {loading && <div className="empty-state">Scoring resumes against the job description…</div>}

          {errors.length > 0 && (
            <div className="alert alert--warn">
              {errors.length} file(s) could not be processed:{" "}
              {errors.map((e) => e.filename).join(", ")}
            </div>
          )}

          {results && results.length > 0 && (
            <div className="ticket-list">
              {results.map((r) => (
                <ResultCard key={r.filename} result={r} />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
