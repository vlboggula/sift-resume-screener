import ScoreBar from "./ScoreBar.jsx";

function rankClass(rank) {
  if (rank === 1) return "rank-badge rank-badge--gold";
  if (rank <= 3) return "rank-badge rank-badge--silver";
  return "rank-badge";
}

export default function ResultCard({ result }) {
  const { rank, candidate_name, filename, final_score, semantic_score, skill_score, matched_skills, missing_skills } = result;

  return (
    <div className="ticket">
      <div className="ticket__stub">
        <div className={rankClass(rank)}>
          <span className="rank-badge__hash">No.</span>
          <span className="rank-badge__num">{String(rank).padStart(2, "0")}</span>
        </div>
        <div className="ticket__score">
          <span className="ticket__score-num">{final_score.toFixed(1)}</span>
          <span className="ticket__score-unit">MATCH</span>
        </div>
      </div>

      <div className="ticket__perf" aria-hidden="true"></div>

      <div className="ticket__body">
        <div className="ticket__header">
          <h3 className="ticket__name">{candidate_name}</h3>
          <span className="ticket__filename">{filename}</span>
        </div>

        <div className="ticket__bars">
          <ScoreBar label="Semantic fit" value={semantic_score} />
          <ScoreBar label="Skill coverage" value={skill_score} />
        </div>

        <div className="ticket__skills">
          <div className="skills-col">
            <span className="skills-col__label skills-col__label--matched">
              Matched ({matched_skills.length})
            </span>
            <div className="skills-tags">
              {matched_skills.length > 0 ? (
                matched_skills.map((s) => (
                  <span key={s} className="tag tag--matched">{s}</span>
                ))
              ) : (
                <span className="skills-empty">No listed skills matched</span>
              )}
            </div>
          </div>
          <div className="skills-col">
            <span className="skills-col__label skills-col__label--missing">
              Gaps ({missing_skills.length})
            </span>
            <div className="skills-tags">
              {missing_skills.length > 0 ? (
                missing_skills.map((s) => (
                  <span key={s} className="tag tag--missing">{s}</span>
                ))
              ) : (
                <span className="skills-empty">All required skills covered</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
