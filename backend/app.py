"""
Resume Screening System — Flask API

Endpoints:
    GET  /api/health          -> liveness check
    POST /api/score           -> score & rank resumes against a job description

Run:
    pip install -r requirements.txt
    python app.py
    (server starts on http://localhost:5000)
"""

import os
import tempfile

from flask import Flask, request, jsonify
from flask_cors import CORS

from resume_parser import parse_resume, extract_candidate_name
from matcher import get_semantic_similarities, score_resume, EMBEDDINGS_AVAILABLE

app = Flask(__name__)

# In production, set ALLOWED_ORIGIN to your deployed frontend URL
# (e.g. https://your-app.vercel.app). Defaults to "*" for local dev.
ALLOWED_ORIGIN = os.environ.get("ALLOWED_ORIGIN", "*")
CORS(app, resources={r"/api/*": {"origins": ALLOWED_ORIGIN}})

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
MAX_FILES = 50


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "embeddings_available": EMBEDDINGS_AVAILABLE})


@app.route("/api/score", methods=["POST"])
def score():
    jd_text = request.form.get("jd_text", "").strip()
    if not jd_text:
        return jsonify({"error": "Job description text is required."}), 400

    files = request.files.getlist("resumes")
    if not files:
        return jsonify({"error": "At least one resume file is required."}), 400
    if len(files) > MAX_FILES:
        return jsonify({"error": f"Too many files. Max {MAX_FILES} per request."}), 400

    filenames, resume_texts, errors = [], [], []

    with tempfile.TemporaryDirectory() as tmpdir:
        for f in files:
            ext = os.path.splitext(f.filename)[1].lower()
            if ext not in ALLOWED_EXTENSIONS:
                errors.append({"filename": f.filename, "error": f"Unsupported file type {ext}"})
                continue

            path = os.path.join(tmpdir, f.filename)
            f.save(path)

            try:
                text = parse_resume(path)
                if not text.strip():
                    errors.append({"filename": f.filename, "error": "No extractable text found."})
                    continue
            except Exception as e:
                errors.append({"filename": f.filename, "error": str(e)})
                continue

            filenames.append(f.filename)
            resume_texts.append(text)

    if not resume_texts:
        return jsonify({"error": "No resumes could be parsed.", "details": errors}), 400

    sims = get_semantic_similarities(jd_text, resume_texts)

    results = []
    for filename, text, sim in zip(filenames, resume_texts, sims):
        result = score_resume(jd_text, text, sim)
        result["filename"] = filename
        result["candidate_name"] = extract_candidate_name(text, fallback=filename)
        results.append(result)

    results.sort(key=lambda r: r["final_score"], reverse=True)
    for i, r in enumerate(results):
        r["rank"] = i + 1

    return jsonify({"results": results, "errors": errors})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "true").lower() == "true"
    app.run(debug=debug, host="0.0.0.0", port=port)
