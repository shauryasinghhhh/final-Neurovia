import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function ReactionDrift() {
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("http://127.0.0.1:8000/reaction_drift")
      .then(res => res.json())
      .then(setData);
  }, []);

  if (!data) return null;

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-3xl mx-auto bg-white shadow rounded-2xl p-8">

        <div className="flex justify-between items-center mb-6">
          <button onClick={() => navigate("/dashboard")} className="text-indigo-600 font-semibold">
            ⬅ Back
          </button>
          <h2 className="text-2xl font-semibold">Reaction Time Drift Analysis</h2>
        </div>

        {data.status && (
          <p className="text-slate-600">{data.status}</p>
        )}

        {data.weekly_average && (
          <div className="space-y-3">
            {data.weekly_average.map((w,i) => (
              <div key={i} className="flex justify-between border-b py-2">
                <span>Week {w.week}</span>
                <span className="font-semibold">{Math.round(w.reaction_time)} ms</span>
              </div>
            ))}
          </div>
        )}

        {data.drift_detected && (
          <div className="mt-6 p-4 bg-red-50 border border-red-300 rounded text-red-700 font-semibold">
            ⚠ Cognitive Drift Detected – Reaction time is slowing significantly.
          </div>
        )}
      </div>
    </div>
  );
}
