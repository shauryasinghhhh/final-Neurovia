import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import axios from "axios";

const START_API = "http://127.0.0.1:8000/start-test";
const DROP_API = "http://127.0.0.1:8000/drop-test";
const API = "http://127.0.0.1:8000/submit-result";

const RULES = ["color", "shape", "count"];

const randomItem = () => ({
  shape: ["●","▲","■"][Math.floor(Math.random()*3)],
  color: ["red","blue","green"][Math.floor(Math.random()*3)],
  count: [1,2,3][Math.floor(Math.random()*3)]
});

export default function ProblemSolvingTask() {
  const navigate = useNavigate();

  // ---------- STRICT MODE GUARD ----------
  const startedRef = useRef(false);

  // ---------- STATE ----------
  const [rule, setRule] = useState(
    () => RULES[Math.floor(Math.random()*3)]
  );

  const [target, setTarget] = useState(randomItem());
  const [options, setOptions] = useState([]);

  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [history, setHistory] = useState([]);

  const [timer, setTimer] = useState(12);
  const [finished, setFinished] = useState(false);

  // ---------- START / DROP ----------
  useEffect(() => {
    if (startedRef.current) return;   // 🔥 prevents double start
    startedRef.current = true;

    const token = localStorage.getItem("token")?.replace(/"/g,"");

    axios.post(
      START_API,
      { test_type: "problem" },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    return () => {
      if (!finished) {
        axios.post(
          DROP_API,
          { test_type: "problem" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
    };
  }, []);

  // ---------- INITIAL SET ----------
  useEffect(() => {
    changeSet();
  }, []);

  // ---------- TIMER ----------
  useEffect(() => {
    if (finished) return;

    if (timer <= 0) {
      submitTest();
      return;
    }

    const interval = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer, finished]);

  // ---------- GENERATE CARDS ----------
  const changeSet = () => {
    const newTarget = randomItem();

    const correctOption = { ...newTarget };
    const wrong1 = randomItem();
    const wrong2 = randomItem();

    const shuffled = [correctOption, wrong1, wrong2]
      .sort(() => Math.random() - 0.5);

    setTarget(newTarget);
    setOptions(shuffled);
  };

  // ---------- MATCH RULE ----------
  const match = (a, b) => a[rule] === b[rule];

  // ---------- USER CHOICE (🔥 +1 SAFE) ----------
  const choose = (card) => {
    if (finished) return;

    const isCorrect = match(card, target);

    setHistory(h => [...h, isCorrect ? 1 : 0]);

    if (isCorrect) {
      setCorrect(c => c + 1);
    }

    // ✅ ALWAYS +1 (never +2)
    setAttempts(prev => {
      const next = prev + 1;

      // change rule every 4 attempts
      if (next % 4 === 0) {
        setRule(RULES[Math.floor(Math.random()*RULES.length)]);
      }

      return next;
    });

    changeSet();
  };

  // ---------- SUBMIT ----------
  const submitTest = async () => {
    if (finished) return;

    setFinished(true);

    const efficiency = Number((correct / (attempts || 1)).toFixed(2));

    const avg = history.reduce((a,b)=>a+b,0) / (history.length || 1);

    const variance = Number(
      (
        history.map(x => (x-avg)**2).reduce((a,b)=>a+b,0) /
        (history.length || 1)
      ).toFixed(2)
    );

    const token = localStorage.getItem("token")?.replace(/"/g,"");

    try {
      await axios.post(
        API,
        {
          test_type: "problem",
          score: correct,
          total: attempts,
          duration_ms: (12 - timer) * 1000,
          efficiency_score: efficiency,
          accuracy_variance: variance
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTimeout(() => navigate("/insights"), 1200);

    } catch (err) {
      console.error(err);
      alert("Failed to save Problem Solving test");
    }
  };

  // ---------- LOADING ----------
  if (options.length === 0) {
    return <div className="pt-28 text-center">Loading task...</div>;
  }

  // ---------- UI ----------
  return (
    <>
      <Navbar/>

      <div className="min-h-screen bg-gray-50 pt-28 px-6">

        <div className="flex justify-between mb-6">
          <button
            onClick={() => navigate("/dashboard")}
            className="text-indigo-600 font-semibold"
          >
            ← Back
          </button>

          <span className="text-lg font-bold">⏱ {timer}s</span>
        </div>

        <div className="bg-white max-w-xl mx-auto p-8 rounded-xl shadow text-center">

          <h1 className="text-2xl font-bold mb-4">Rule Discovery Task</h1>

          <p className="text-sm text-gray-500 mb-3">
            Match by: <b>{rule}</b>
          </p>

          {/* Target */}
          <div className="mb-6">
            <span style={{color:target.color}} className="text-4xl">
              {target.shape.repeat(target.count)}
            </span>
          </div>

          {/* Options */}
          <div className="flex justify-around">
            {options.map((o,i)=>(
              <div
                key={i}
                onClick={()=>choose(o)}
                className="cursor-pointer border p-4 rounded hover:bg-indigo-50"
              >
                <span style={{color:o.color}} className="text-3xl">
                  {o.shape.repeat(o.count)}
                </span>
              </div>
            ))}
          </div>

          {/* Manual Submit */}
          {!finished && (
            <button
              onClick={submitTest}
              className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded"
            >
              Submit Test
            </button>
          )}

          {finished && (
            <p className="text-xl text-green-600 mt-6">
              Test Completed ✔ Redirecting...
            </p>
          )}
        </div>
      </div>

      <Footer/>
    </>
  );
}
