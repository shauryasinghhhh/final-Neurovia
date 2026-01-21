import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function CognitiveHealth() {
  const [data,setData]=useState(null);
  const navigate=useNavigate();

  useEffect(()=>{
    fetch("http://127.0.0.1:8000/cognitive_health")
      .then(r=>r.json())
      .then(setData);
  },[]);

  if(!data) return null;

  return(
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-xl mx-auto bg-white shadow rounded-xl p-8">
        <button onClick={()=>navigate("/dashboard")} className="text-indigo-600 mb-4">⬅ Back</button>

        <h2 className="text-2xl font-semibold mb-4">Cognitive Health Report</h2>

        {data.status && <p>{data.status}</p>}

        {data.final_score && (
          <>
            <div className="text-4xl font-bold text-indigo-600 mb-6">
              {data.final_score} / 100
            </div>

            <ul className="space-y-2 text-slate-700">
              <li>Reaction Speed: {data.reaction_component}</li>
              <li>Attention: {data.attention_component}</li>
              <li>Completion Rate: {data.completion_component}%</li>
              <li>Consistency: {data.consistency_component}</li>
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
