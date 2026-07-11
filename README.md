# Sift — Resume Screening System

Automatically filters and ranks resumes against a job description using
semantic (Sentence-BERT) matching combined with rule-based skill matching.

## Project Structure

```
resume-screening-app/
├── backend/                 Flask API
│   ├── app.py                Main server + /api/score endpoint
│   ├── matcher.py             Semantic similarity + scoring logic
│   ├── resume_parser.py       PDF/DOCX/TXT text extraction
│   ├── skills_data.py         Curated skills keyword database
│   ├── requirements.txt
│   └── sample_data/           Sample JD + 3 sample resumes to test with
└── frontend/                 React (Vite) UI
    ├── src/App.jsx            Main screen: JD input, upload, results
    ├── src/components/        ResultCard, ScoreBar
    └── package.json
```

## How Scoring Works

For each resume:
1. **Semantic score** — cosine similarity between Sentence-BERT embeddings
   of the job description and the resume text (captures meaning, not just
   exact keywords). Falls back to TF-IDF cosine similarity automatically
   if the embedding model isn't available (e.g. no internet on first run).
2. **Skill score** — percentage of skills mentioned in the JD (from a
   curated ~150-skill list) that are also present in the resume.
3. **Final score** = `0.6 × semantic_score + 0.4 × skill_score`

Resumes are ranked by final score, and each result shows which required
skills were matched vs. missing — so a recruiter can see *why* a resume
scored the way it did, not just the number.

## Setup

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

The API runs at `http://localhost:5000`. On first run, it will download
the `all-MiniLM-L6-v2` sentence-embedding model (~90MB) — this needs an
internet connection once. If it can't download, the app automatically
falls back to TF-IDF matching so it still works.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api` calls
to the Flask backend, so both need to be running.

### 3. Try it

Click **"Use sample job description"**, then upload the three files in
`backend/sample_data/` (`resume_1_strong_match.txt`,
`resume_2_partial_match.txt`, `resume_3_weak_match.txt`) to see ranked
results before uploading your own resumes.

## Extending This Project

- **Add PDF export** of the ranked shortlist (e.g. with `reportlab`)
- **Tune the weighting** in `matcher.score_resume()` (currently 60/40
  semantic/skill split)
- **Expand `skills_data.SKILLS_DB`** for your specific domain/industry
- **Add authentication + a database** (e.g. PostgreSQL) to persist job
  postings and candidate history across sessions
- **Bias mitigation**: strip names/contact info before scoring so the
  model can't be influenced by them
- **Batch upload from a folder** instead of one-by-one file picking

## Known Limitations

- Skill matching is keyword-based (exact substring match), so skill
  synonyms not in `skills_data.py` won't be caught — extend the list as
  needed.
- Resume parsing quality depends on how the source PDF/DOCX is
  formatted; heavily designed resumes (multi-column, image-based) may
  extract poorly.
- The embedding model runs on CPU by default; scoring 50 resumes at
  once may take a few seconds.
