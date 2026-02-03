import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid
} from "recharts";

export default function Insights() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [mode, setMode] = useState(null);
  const [lastTestAI, setLastTestAI] = useState(null);
  const [aiPrediction, setAiPrediction] = useState(null);
  const [demo, setDemo] = useState(null);
  // 🔥 prepare demographic chart data (3 tests only)
  const ageChartData = demo

  ? Object.entries(demo.age_groups).map(([group, stats]) => ({
      group,
      reaction: stats.reaction ?? 0,
memory: stats.memory ?? 0,
attention: stats.attention ?? 0,
decision: stats.decision ?? 0,
problem: stats.problem ?? 0,
reasoning: stats.reasoning ?? 0

    }))
  : [];
  // 🔥 Gender chart
const genderChartData = demo
  ? Object.entries(demo.gender_groups || {}).map(([group, stats]) => ({
      group,
      reaction: stats.reaction ?? 0,
memory: stats.memory ?? 0,
attention: stats.attention ?? 0,
decision: stats.decision ?? 0,
problem: stats.problem ?? 0,
reasoning: stats.reasoning ?? 0

    }))
  : [];

// 🔥 Education chart
const educationChartData = demo
  ? Object.entries(demo.education_groups || {}).map(([group, stats]) => ({
      group,
      reaction: stats.reaction ?? 0,
memory: stats.memory ?? 0,
attention: stats.attention ?? 0,
decision: stats.decision ?? 0,
problem: stats.problem ?? 0,
reasoning: stats.reasoning ?? 0

    }))
  : [];



  // useEffect(() => {
  //   const token = localStorage.getItem("token")?.replace(/"/g,"");
  
  //   axios.get("http://127.0.0.1:8000/demographic-insights", {
  //     headers: { Authorization: `Bearer ${token}` }
  //   })
  //   .then(res => setDemo(res.data))
  //   .catch(console.error);
  
  // }, []);
  

  useEffect(() => {
    const fetchInsights = async () => {
      const token = localStorage.getItem("token")?.replace(/"/g, "");

      if (!token) {
        navigate("/signin");
        return;
      }

      try {
        const res = await axios.get("http://127.0.0.1:8000/insights", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);// ALSO fetch latest test AI automatically
        const demoRes = await axios.get(
          "http://127.0.0.1:8000/demographic-insights",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        
        setDemo(demoRes.data);
        console.log(demoRes.data);
        
        const fetchLatestAI = async () => {
          const token = localStorage.getItem("token")?.replace(/"/g, "");
          const resResults = await axios.get("http://127.0.0.1:8000/results", {
            headers: { Authorization: `Bearer ${token}` }
          });
        
          const tests = resResults.data;

// Priority order for "meaningful" insights
const priorityOrder = [
  "reaction",
  "decision",
  "memory",
  "attention",
  "problem",
  "reasoning"
];

// Find the first test in priority order that actually exists in results
let chosenTest = null;

for (let testType of priorityOrder) {
  const found = tests.find(t => t.test_type === testType);
  if (found) {
    chosenTest = found;
    break;
  }
}

// If nothing matched (rare case), fall back to most recent
const latest = chosenTest || tests[0];

if (latest) {
  fetchLastTestAI(latest.test_type);
}

        };
        
        fetchLatestAI();
        const fetchAIPrediction = async () => {
          const token = localStorage.getItem("token")?.replace(/"/g, "");
        
          try {
            const res = await axios.get("http://127.0.0.1:8000/ai-prediction", {
              headers: { Authorization: `Bearer ${token}` }
            });
        
            setAiPrediction(res.data);
          } catch (err) {
            console.log("AI Prediction error:", err);
          }
        };
        
        fetchAIPrediction();
        
        
      } catch {
        localStorage.removeItem("token");
        navigate("/signin");
      }
    };

    fetchInsights();
  }, [navigate]);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem("token")?.replace(/"/g, "");
      const res = await axios.get("http://127.0.0.1:8000/analytics", {
        headers: { Authorization: `Bearer ${token}` }
      });

      setAnalytics(res.data);

      const resResults = await axios.get("http://127.0.0.1:8000/results", {
        headers: { Authorization: `Bearer ${token}` }
      });

      const tests = resResults.data;

const priorityOrder = [
  "reaction",
  "decision",
  "memory",
  "attention",
  "problem",
  "reasoning"
];

let chosenTest = null;

for (let testType of priorityOrder) {
  const found = tests.find(t => t.test_type === testType);
  if (found) {
    chosenTest = found;
    break;
  }
}

const latest = chosenTest || tests[0];

if (latest) {
  fetchLastTestAI(latest.test_type);
}

      

      setMode("completion");
    } catch (err) {
      console.log("Analytics error", err);
    }
  };

  const fetchLastTestAI = async (lastTestType) => {
    try {
      const token = localStorage.getItem("token")?.replace(/"/g, "");

      let endpoint = null;

      if (lastTestType === "reaction") {
        endpoint = "http://127.0.0.1:8000/ai/reaction-insight";
      } else if (lastTestType === "decision") {
        endpoint = "http://127.0.0.1:8000/ai/decision-insight";
      } else if (lastTestType === "memory") {
        endpoint = "http://127.0.0.1:8000/ai/memory-insight";
      } else if (lastTestType === "attention") {
        endpoint = "http://127.0.0.1:8000/ai/attention-insight";
      } else if (lastTestType === "problem") {
        endpoint = "http://127.0.0.1:8000/ai/problem-insight";
      } else if (lastTestType === "reasoning") {
        endpoint = "http://127.0.0.1:8000/ai/reasoning-insight";
      } else {
        return;
      }
      

      const res = await axios.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setLastTestAI({
        test: lastTestType,
        ...res.data
      });
    } catch (err) {
      console.log("Per-test AI error:", err);
    }
  };

  if (!data) return <div className="p-10 text-center text-lg">Loading your insights...</div>;

  const colorMap = {
    reaction: "border-rose-200 bg-rose-50 text-rose-600",
    memory: "border-purple-200 bg-purple-50 text-purple-600",
    attention: "border-sky-200 bg-sky-50 text-sky-600",
    decision: "border-amber-200 bg-amber-50 text-amber-600",
    problem: "border-emerald-200 bg-emerald-50 text-emerald-600",
    reasoning: "border-indigo-200 bg-indigo-50 text-indigo-600"
  };

  const METRICS = ["attempts", "average_score", "trend", "status"];

  const Card = ({ name, stats }) => {
    const color = colorMap[name] || "border-slate-200 bg-white text-slate-700";

    return (
      <div className={`rounded-2xl border p-6 shadow-sm hover:shadow-md transition ${color}`}>
        <h2 className="text-lg font-bold capitalize mb-4 tracking-wide">
          {name}
        </h2>

        <div className="space-y-2 text-sm text-slate-700">
          {METRICS.map(key => (
            <div key={key} className="flex justify-between border-b border-slate-100 pb-1">
              <span className="capitalize">{key.replace("_", " ")}</span>
              <span className="font-semibold">{stats[key] ?? "N/A"}</span>
            </div>
          ))}
        </div>
        {stats.is_anomaly && (
        <p className="mt-3 text-sm font-semibold text-red-600">
          Latest attempt looks unusual
        </p>
      )}

      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-10">
      <div className="flex justify-between items-start mb-6">
        {aiPrediction && (
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-white p-5 shadow-sm max-w-md">
            <h2 className="text-xs uppercase tracking-wide text-indigo-500 mb-1">
              🤖 AI Forecast
            </h2>
  
            <p className="text-base font-semibold text-indigo-700">
              {aiPrediction.prediction}
            </p>
  
            {aiPrediction.confidence !== undefined && (
              <p className="text-sm text-slate-600">
                Confidence: <b>{aiPrediction.confidence}%</b>
              </p>
            )}
          </div>
        )}
  
        <button
          onClick={() => navigate("/dashboard")}
          className="text-indigo-600 font-semibold hover:underline"
        >
          ← Back to Dashboard
        </button>
      </div>
  
      {lastTestAI && (
  <div className="mb-8 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-white p-6 shadow-sm">


          <h2 className="text-sm uppercase tracking-wide text-indigo-500 mb-2">
            🧠 Latest Test Insight: {lastTestAI.test.toUpperCase()}
          </h2>

          <p className="text-lg font-semibold text-indigo-700 mb-2">
            {lastTestAI.insight}
          </p>

          {lastTestAI.stability && (
            <p className="text-sm text-slate-600">
              Stability: <b>{Math.round(lastTestAI.stability)} ms</b>
            </p>
          )}

{lastTestAI.avg_impulsivity != null && (

            <p className="text-sm text-slate-600">
              Impulsivity Index: <b>{lastTestAI.avg_impulsivity.toFixed(2)}</b>
            </p>
          )}
        </div>
      )}

      <h1 className="text-3xl font-bold mb-8">
        Neurovia Cognitive Health Dashboard
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        <button
          onClick={fetchAnalytics}
          className="rounded-2xl border border-indigo-200 bg-white px-6 py-5 text-left shadow-sm transition hover:shadow-md"
        >
          <p className="text-xs uppercase tracking-wide text-indigo-400">
            Overview
          </p>
          <h3 className="mt-1 text-base font-semibold text-indigo-700">
            Test Completion Analytics
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Monitor completion frequency across all cognitive tasks.
          </p>
        </button>

        <button
          onClick={() => setMode("drift")}
          className="rounded-2xl border border-rose-200 bg-white px-6 py-5 text-left shadow-sm transition hover:shadow-md"
        >
          <p className="text-xs uppercase tracking-wide text-rose-400">
            Performance Change
          </p>
          <h3 className="mt-1 text-base font-semibold text-rose-600">
            Reaction Drift Analysis
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Identify sudden slowdowns in reaction performance.
          </p>
        </button>

        <button
          onClick={() => setMode("health")}
          className="rounded-2xl border border-emerald-200 bg-white px-6 py-5 text-left shadow-sm transition hover:shadow-md"
        >
          <p className="text-xs uppercase tracking-wide text-emerald-400">
            Summary
          </p>
          <h3 className="mt-1 text-base font-semibold text-emerald-600">
            Cognitive Health Index
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Aggregated indicator of overall mental performance.
          </p>
        </button>

        <button
          onClick={() => setMode("trend")}
          className="rounded-2xl border border-sky-200 bg-white px-6 py-5 text-left shadow-sm transition hover:shadow-md"
        >
          <p className="text-xs uppercase tracking-wide text-sky-400">
            Progress Pattern
          </p>
          <h3 className="mt-1 text-base font-semibold text-sky-600">
            Reaction Trend Tracking
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Track gradual changes in reaction times over sessions.
          </p>
        </button>
      </div>

      {mode === "completion" && analytics && (
        <div className="bg-white p-6 rounded-xl shadow mb-10">
          <h2 className="text-xl font-bold mb-4">Test Completion</h2>
          {Object.entries(analytics.completion).map(([k, v]) => (
            <p key={k} className="capitalize">
              <b>{k}:</b> {v}
            </p>
          ))}
        </div>
      )}
      {mode === "completion" && analytics?.dropout && (


  <div className="bg-white p-6 rounded-xl shadow mb-10 border border-indigo-100">
    <h2 className="text-xl font-bold mb-4 text-indigo-700">
      Test Dropout Analysis
    </h2>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {Object.entries(analytics.dropout || {}).map(([test, stats]) => (

        <div
          key={test}
          className="rounded-2xl border border-slate-200 p-5 bg-white shadow-sm hover:shadow-md transition"

        >
          <h3 className="font-semibold capitalize mb-2">{test}</h3>

          <p className="text-sm">
            <b>Started:</b> {stats.started}
          </p>
          <p className="text-sm">
            <b>Completed:</b> {stats.completed}
          </p>
          <p className="text-sm">
            <b>Dropped:</b> {stats.dropped}
          </p>
          <p className="text-sm">
            <b>Dropout Rate:</b>{" "}
            <span className="font-semibold text-red-600">
              {stats.dropout_rate}%
            </span>
          </p>
        </div>
      ))}
    </div>
  </div>
)}


      {mode === "drift" && analytics && (
        <div className="bg-white p-6 rounded-xl shadow mb-10">
          <h2 className="text-xl font-bold mb-4 text-red-500">Reaction Drift</h2>
          {analytics.reaction_drift.map((d, i) => (
            <p key={i}>Session {i + 1}: {d} ms</p>
          ))}
        </div>
      )}

      {mode === "health" && analytics && (
        <div className="bg-white p-6 rounded-xl shadow mb-10">
          <h2 className="text-xl font-bold mb-4 text-green-600">
            Cognitive Health
          </h2>
          <p className="text-4xl font-bold">
            {analytics.cognitive_health}%
          </p>
        </div>
      )}

      {mode === "trend" && analytics && (
        <div className="bg-white p-6 rounded-xl shadow mb-10">
          <h2 className="text-xl font-bold mb-4 text-blue-600">
            Reaction Trend
          </h2>
          {analytics.reaction_trend.map((d, i) => (
            <p key={i}>Attempt {i + 1}: {d} ms</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {Object.entries(data).map(([test, stats]) => (
          <Card key={test} name={test} stats={stats} />
        ))}
      </div>
      
      {/* ================= DEMOGRAPHIC CHARTS ================= */}
{demo && (
  <>
    {/* ================= AGE ================= */}
    <div className="bg-white p-8 rounded-2xl shadow-md border border-slate-200 mb-12">
      <h2 className="text-xl font-bold mb-1">
        📊 Population Cognitive Performance by Age
      </h2>
      <p className="text-sm text-slate-500 mb-6">
        Aggregated averages across all users (not personal scores)
      </p>

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={ageChartData} barCategoryGap="25%">
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="group" />
          <YAxis />
          <Tooltip />
          <Legend iconType="circle" />

          <Bar dataKey="reaction" fill="#f43f5e" radius={[6,6,0,0]} />
          <Bar dataKey="memory" fill="#8b5cf6" radius={[6,6,0,0]} />
          <Bar dataKey="attention" fill="#0ea5e9" radius={[6,6,0,0]} />
          <Bar dataKey="decision" fill="#f59e0b" radius={[6,6,0,0]} />
          <Bar dataKey="problem" fill="#10b981" radius={[6,6,0,0]} />
          <Bar dataKey="reasoning" fill="#6366f1" radius={[6,6,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>


    {/* ================= GENDER ================= */}
    <div className="bg-white p-8 rounded-2xl shadow-md border border-slate-200 mb-12">
      <h2 className="text-xl font-bold mb-6">
        👫 Cognitive Performance by Gender
      </h2>

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={genderChartData} barCategoryGap="25%">
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="group" />
          <YAxis />
          <Tooltip />
          <Legend iconType="circle" />

          <Bar dataKey="reaction" fill="#f43f5e" radius={[6,6,0,0]} />
          <Bar dataKey="memory" fill="#8b5cf6" radius={[6,6,0,0]} />
          <Bar dataKey="attention" fill="#0ea5e9" radius={[6,6,0,0]} />
          <Bar dataKey="decision" fill="#f59e0b" radius={[6,6,0,0]} />
          <Bar dataKey="problem" fill="#10b981" radius={[6,6,0,0]} />
          <Bar dataKey="reasoning" fill="#6366f1" radius={[6,6,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>


    {/* ================= EDUCATION ================= */}
    <div className="bg-white p-8 rounded-2xl shadow-md border border-slate-200 mb-12">
      <h2 className="text-xl font-bold mb-6">
        🎓 Cognitive Performance by Education Level
      </h2>

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={educationChartData} barCategoryGap="25%">
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="group" />
          <YAxis />
          <Tooltip />
          <Legend iconType="circle" />

          <Bar dataKey="reaction" fill="#f43f5e" radius={[6,6,0,0]} />
          <Bar dataKey="memory" fill="#8b5cf6" radius={[6,6,0,0]} />
          <Bar dataKey="attention" fill="#0ea5e9" radius={[6,6,0,0]} />
          <Bar dataKey="decision" fill="#f59e0b" radius={[6,6,0,0]} />
          <Bar dataKey="problem" fill="#10b981" radius={[6,6,0,0]} />
          <Bar dataKey="reasoning" fill="#6366f1" radius={[6,6,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </>
)}
</div>
);
}
