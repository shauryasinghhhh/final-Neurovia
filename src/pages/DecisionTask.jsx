import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import axios from "axios";

const API = "http://127.0.0.1:8000/submit-result";

const CHOICES = [
  { now: 200, later: 500, days: 7 },
  { now: 300, later: 700, days: 14 },
  { now: 400, later: 1000, days: 30 },
  { now: 250, later: 800, days: 21 },
  { now: 350, later: 900, days: 28 }
];

export default function DecisionTask() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [delayed, setDelayed] = useState(0);
  const [immediate, setImmediate] = useState(0);
  const [timer, setTimer] = useState(12);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (finished) return;
    if (timer <= 0) submitTest();
    const interval = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer, finished]);

  const chooseNow = () => {
    if (finished) return;
    setImmediate(i => i + 1);
    next();
  };

  const chooseLater = () => {
    if (finished) return;
    setDelayed(d => d + 1);
    next();
  };

  const next = () => {
    if (index < CHOICES.length - 1) setIndex(i => i + 1);
    else submitTest();
  };

  const submitTest = async () => {
    if (finished) return;
    setFinished(true);

    const total = delayed + immediate || 1;

    const impulsivity = Number((immediate / total).toFixed(2));
    const riskBias = Number((delayed / total).toFixed(2));

    const token = localStorage.getItem("token")?.replace(/"/g,"");

    try {
      await axios.post(
        API,
        {
          test_type: "decision",
          score: delayed,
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

  const cur = CHOICES[index];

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
            <div className="grid grid-cols-2 gap-6">
              <button onClick={chooseNow} className="bg-red-500 text-white py-4 rounded text-lg">
                ₹{cur.now} Today
              </button>
              <button onClick={chooseLater} className="bg-green-500 text-white py-4 rounded text-lg">
                ₹{cur.later} in {cur.days} days
              </button>
            </div>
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
