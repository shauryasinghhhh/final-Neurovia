import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import axios from "axios";

const START_API = "http://127.0.0.1:8000/start-test";
const DROP_API = "http://127.0.0.1:8000/drop-test";
const API = "http://127.0.0.1:8000/submit-result";

export default function ReasoningTask() {
  const navigate = useNavigate();

  // ---------------- STATE ----------------
  const [questions, setQuestions] = useState([]);
  const [q, setQ] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [history, setHistory] = useState([]);
  const [timer, setTimer] = useState(12);
  const [finished, setFinished] = useState(false);

  const startedRef = useRef(false);

  // ---------------- START TEST + FETCH TASK ----------------
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const token = localStorage.getItem("token")?.replace(/"/g, "");

    const init = async () => {
      await axios.post(
        START_API,
        { test_type: "reasoning" },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 🔥 regenerative reasoning questions
      const res = await axios.get(
        "http://127.0.0.1:8000/task/reasoning",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setQuestions(res.data.questions);
    };

    init();

    return () => {
      if (!finished) {
        axios.post(
          DROP_API,
          { test_type: "reasoning" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
    };
  }, []);

  // ---------------- TIMER ----------------
  useEffect(() => {
    if (finished) return;

    if (timer <= 0) {
      submitTest();
      return;
    }

    const interval = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer, finished]);

  // ---------------- ANSWER ----------------
  const answer = (choice) => {
    if (finished) return;

    const isCorrect = choice === questions[q].answer;

    setHistory(h => [...h, isCorrect ? 1 : 0]);
    setAttempts(a => a + 1);
    if (isCorrect) setCorrect(c => c + 1);

    if (q < questions.length - 1) setQ(i => i + 1);
    else submitTest();
  };

  // ---------------- SUBMIT ----------------
  const submitTest = async () => {
    if (finished) return;
    setFinished(true);

    const logicConsistency = Number((correct / (attempts || 1)).toFixed(2));
    const improvementRate =
      history.length > 1
        ? Number((history[history.length - 1] - history[0]).toFixed(2))
        : 0;

    const token = localStorage.getItem("token")?.replace(/"/g, "");

    try {
      await axios.post(
        API,
        {
          test_type: "reasoning",
          score: correct,
          total: attempts,
          duration_ms: (12 - timer) * 1000,
          logic_consistency: logicConsistency,
          improvement_rate: improvementRate
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTimeout(() => navigate("/insights"), 1500);
    } catch (err) {
      alert("Failed to save Reasoning result");
      console.error(err);
    }
  };

  // ---------------- LOADING GUARD ----------------
  if (questions.length === 0) {
    return <div className="pt-28 text-center">Loading task...</div>;
  }

  const cur = questions[q];

  // ---------------- UI ----------------
  return (
    <>
      <Navbar />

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
          <h1 className="text-2xl font-bold mb-6">
            Pattern Reasoning Test
          </h1>

          {/* Sequence */}
          <div className="mb-8">
            <p className="text-3xl font-bold">
              {cur.sequence.join(" , ")} , ?
            </p>
            <p className="text-gray-500 mt-2">
              Choose the next number
            </p>
          </div>

          {/* Options */}
         {/* Options */}
{!finished && (
  <>
    <div className="grid grid-cols-2 gap-4">
      {cur.options.map((opt, i) => (
        <button
          key={i}
          onClick={() => answer(opt)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded text-lg font-semibold"
        >
          {opt}
        </button>
      ))}
    </div>

    {/* ✅ NEW SUBMIT BUTTON */}
    <button
      onClick={submitTest}
      className="mt-6 bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-lg font-semibold"
    >
      Submit Test
    </button>
  </>
)}


          {/* Finished */}
          {finished && (
            <p className="text-xl text-green-600 mt-6">
              Test Completed ✔ Redirecting...
            </p>
          )}
        </div>
      </div>

      <Footer />
    </>
  );
}
