import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Dashboard() {
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [aiData, setAiData] = useState(null);


  useEffect(() => {
    const fetchResults = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("http://127.0.0.1:8000/results", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setResults(res.data);
      } catch (err) {
        console.error(err);
      }
    };

    const fetchAIHealth = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("http://127.0.0.1:8000/ai/overall-health", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAiData(res.data);
      } catch {
        setAiData({ cognitive_health: null, prediction: "Prediction unavailable" });
      }
    };
    
    

    fetchResults();
    fetchAIHealth();

  }, []);

  const tasks = [
    { title: "Working Memory Evaluation", description: "Evaluates short-term and working memory capacity.", path: "/task/memory" },
    { title: "Sustained Attention Assessment", description: "Measures vigilance and attention stability.", path: "/task/attention" },
    { title: "Executive Function & Logical Reasoning", description: "Assesses planning, reasoning, and flexibility.", path: "/task/problem-solving" },
    { title: "Logical Reasoning Assessment", description: "Evaluates abstract reasoning and inference ability.", path: "/task/reasoning" },
    { title: "Reaction Time & Processing Speed", description: "Measures response latency and neural speed.", path: "/task/reaction" },
    { title: "Decision-Making Under Uncertainty", description: "Assesses judgment under incomplete information.", path: "/task/decision" },
  ];

  const attentionResults = results.filter(r => r.test_type === "attention");

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-slate-200">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between">
          <h1 className="text-lg font-semibold text-indigo-600">Neurovia</h1>
          <div className="flex gap-6 text-sm">
            <button onClick={() => navigate("/insights")} className="text-slate-600 hover:text-indigo-600">Cognitive Insights</button>
            <button onClick={() => navigate("/profile")} className="text-slate-600 hover:text-indigo-600">Profile</button>
            <button onClick={() => { localStorage.removeItem("token"); navigate("/signin"); }} className="text-slate-600 hover:text-red-500">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">

    {/* AI Forecast */}
<div className="mb-10 rounded-3xl border border-indigo-200 bg-gradient-to-r from-indigo-100 via-white to-sky-100 px-10 py-8 shadow-md">
  <h3 className="text-sm uppercase tracking-wider text-indigo-500">
    Neuro Health Outlook
  </h3>

  {aiData ? (
    <>
      <p className="mt-2 text-2xl font-bold text-indigo-700">
        {aiData.prediction}
      </p>
      {aiData.cognitive_health !== null && (
        <p className="mt-2 text-lg text-slate-700">
          Cognitive Health Score:{" "}
          <span className="font-semibold text-indigo-600">
            {aiData.cognitive_health}/100
          </span>
        </p>
      )}
    </>
  ) : (
    <p className="mt-2 text-xl text-indigo-600">
      Analyzing your cognitive patterns...
    </p>
  )}
</div>
   
{/* Performance Streak */}
<div className="mb-12 rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-100 to-white px-10 py-8 shadow-sm">
  <h3 className="text-sm uppercase tracking-wider text-amber-500">
    Performance Streak
  </h3>

  {results.length > 0 ? (
    <>
      <p className="mt-4 text-lg font-semibold text-amber-700">
        You have completed {results.length} tests so far 
      </p>

      <p className="text-slate-600 mt-1">
        Stay consistent — regular testing helps track your cognitive growth.
      </p>

      <button
        onClick={() => navigate("/insights")}
        className="mt-4 text-sm text-indigo-600 hover:underline"
      >
        View your insights →
      </button>
    </>
  ) : (
    <p className="mt-4 text-amber-600">
      Start your first test to begin your streak!
    </p>
  )}
</div>




        {/* TASKS */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {tasks.map((task, i) => (
           <div key={i} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-7 transition hover:shadow-lg hover:-translate-y-1">

              <h3 className="text-lg font-semibold text-slate-900">{task.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{task.description}</p>
              <button onClick={() => navigate(task.path)} className="mt-auto border border-indigo-600 py-2 text-indigo-600 rounded hover:bg-indigo-600 hover:text-white">
                Start Assessment
              </button>
            </div>
          ))}
        </div>

      </main>
    </div>
  );
}
