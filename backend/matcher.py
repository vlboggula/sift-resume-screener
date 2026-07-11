"""
Matching and scoring logic.

Uses Sentence-BERT embeddings for semantic similarity between a job
description and each resume, combined with rule-based skill matching
pulled from skills_data.SKILLS_DB.

Falls back to TF-IDF cosine similarity automatically if
sentence-transformers / its model weights aren't available (e.g. no
internet access to download the model on first run), so the app still
works end-to-end.
"""

from typing import List, Dict, Set

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from skills_data import SKILLS_DB

# --- Try to load a sentence-embedding model; fall back gracefully ---------
_model = None
EMBEDDINGS_AVAILABLE = False
try:
    from sentence_transformers import SentenceTransformer

    _model = SentenceTransformer("all-MiniLM-L6-v2")
    EMBEDDINGS_AVAILABLE = True
except Exception:
    _model = None
    EMBEDDINGS_AVAILABLE = False


def get_semantic_similarities(jd_text: str, resume_texts: List[str]) -> List[float]:
    """Returns a cosine-similarity score in [0, 1] for each resume vs the JD."""
    if not resume_texts:
        return []

    if EMBEDDINGS_AVAILABLE:
        jd_emb = _model.encode([jd_text])
        res_emb = _model.encode(resume_texts)
        sims = cosine_similarity(jd_emb, res_emb)[0]
    else:
        vectorizer = TfidfVectorizer(stop_words="english")
        corpus = [jd_text] + resume_texts
        tfidf = vectorizer.fit_transform(corpus)
        sims = cosine_similarity(tfidf[0:1], tfidf[1:])[0]

    # Clip into [0, 1] — TF-IDF/cosine can occasionally be slightly negative
    return [max(0.0, min(1.0, float(s))) for s in sims]


def extract_skills(text: str) -> Set[str]:
    """Simple case-insensitive keyword match against the curated skills DB."""
    text_lower = text.lower()
    found = set()
    for skill in SKILLS_DB:
        if skill.lower() in text_lower:
            found.add(skill)
    return found


def score_resume(
    jd_text: str,
    resume_text: str,
    semantic_sim: float,
    weight_semantic: float = 0.6,
    weight_skills: float = 0.4,
) -> Dict:
    jd_skills = extract_skills(jd_text)
    resume_skills = extract_skills(resume_text)

    matched = sorted(jd_skills & resume_skills)
    missing = sorted(jd_skills - resume_skills)

    skill_score = (len(matched) / len(jd_skills)) if jd_skills else 0.0
    final_score = (weight_semantic * semantic_sim) + (weight_skills * skill_score)

    return {
        "semantic_score": round(semantic_sim * 100, 1),
        "skill_score": round(skill_score * 100, 1),
        "final_score": round(final_score * 100, 1),
        "matched_skills": matched,
        "missing_skills": missing,
        "embeddings_used": EMBEDDINGS_AVAILABLE,
    }
