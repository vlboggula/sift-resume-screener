export default function ScoreBar({ label, value }) {
  return (
    <div className="score-bar-row">
      <span className="score-bar-label">{label}</span>
      <div className="score-bar-track">
        <div
          className="score-bar-fill"
          style={{ width: `${Math.max(2, value)}%` }}
        />
      </div>
      <span className="score-bar-value">{value.toFixed(1)}%</span>
    </div>
  );
}
