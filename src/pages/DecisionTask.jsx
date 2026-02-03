import { useState, useEffect, useRef } from "react";

import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import axios from "axios";
const START_API = "http://127.0.0.1:8000/start-test";
const DROP_API = "http://127.0.0.1:8000/drop-test";


const API = "http://127.0.0.1:8000/submit-result";



export default function DecisionTask() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState([]);
const [safeCount, setSafeCount] = useState(0);
const [riskyCount, setRiskyCount] = useState(0);
const startedRef = useRef(false);

  const [timer, setTimer] = useState(12);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
  
    const token = localStorage.getItem("token")?.replace(/"/g,"");
  
    const init = async () => {
      await axios.post(
        START_API,
        { test_type: "decision" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
  
      // 🔥 fetch Level-3 tasks
      const res = await axios.get(
        "http://127.0.0.1:8000/task/decision",
        { headers: { Authorization: `Bearer ${token}` } }
      );
  
      setChoices(res.data.choices);
    };
  
    init();
  
    return () => {
      if (!finished) {
        axios.post(
          DROP_API,
          { test_type: "decision" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
    };
  }, []);
  
  

  useEffect(() => {
    if (finished) return;
    if (timer <= 0) submitTest();
    const interval = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer, finished]);

  const chooseSafe = () => {
    if (finished) return;
    setSafeCount(s => s + 1);
    next();
  };
  
  const chooseRisky = () => {
    if (finished) return;
    setRiskyCount(r => r + 1);
    next();
  };
  

  const next = () => {
    if (index < choices.length - 1) setIndex(i => i + 1);
    else submitTest();
  };

  const submitTest = async () => {
    if (finished) return;
    setFinished(true);

    const total = safeCount + riskyCount || 1;

const riskBias = Number((riskyCount / total).toFixed(2));
const impulsivity = Number((riskyCount / total).toFixed(2));

    const token = localStorage.getItem("token")?.replace(/"/g,"");

    try {
      await axios.post(
        API,
        {
          test_type: "decision",
          score: riskyCount,
          total: total,
          duration_ms: (12 - timer) * 1000,
          impulsivity_index: impulsivity,
          risk_bias: riskBias
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTimeout(() => navigate("/insights"), 1500);
    } catch (err) {
      console.error(err);
      alert("Failed to save Decision test");
    }
  };

  const cur = choices[index];
  if (choices.length === 0)
  return <div className="pt-28 text-center">Loading task...</div>;

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="flex justify-between mb-6">
          <button onClick={() => navigate("/dashboard")} className="text-indigo-600 font-semibold">
            ← Back
          </button>
          <span className="text-lg font-bold">⏱ {timer}s</span>
        </div>

        <div className="bg-white max-w-xl mx-auto p-8 rounded-xl shadow text-center">
          <h1 className="text-2xl font-bold mb-6">Decision Making Test</h1>
          <p className="mb-4">Choose the option you genuinely prefer.</p>

          {!finished && (
  <>
    <div className="grid grid-cols-2 gap-6">
      <button
        onClick={chooseSafe}
        className="bg-blue-500 text-white py-4 rounded text-lg"
      >
        {cur.safe_text}
      </button>

      <button
        onClick={chooseRisky}
        className="bg-orange-500 text-white py-4 rounded text-lg"
      >
        {cur.risky_text}
      </button>
    </div>

    {/* ✅ NEW SUBMIT BUTTON */}
    <button
      onClick={submitTest}
      className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700"
    >
      Submit Test
    </button>
  </>
)}


          {finished && (
            <p className="text-xl text-green-600 mt-6 font-semibold">
              Test Completed ✔ Redirecting to Insights...
            </p>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}
