import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import axios from "axios";

const API = "http://127.0.0.1:8000/submit-result";

const QUESTIONS = [
  { premises: ["All A are B", "Some B are C"], conclusion: "Some A are C", answer: "cannot" },
  { premises: ["All dogs are animals", "All animals are living beings"], conclusion: "All dogs are living beings", answer: "true" },
  { premises: ["Some cars are electric", "No electric cars use petrol"], conclusion: "Some cars use petrol", answer: "cannot" },
  { premises: ["All doctors are educated", "Some people are doctors"], conclusion: "Some people are educated", answer: "true" }
];

export default function ReasoningTask() {
  const navigate = useNavigate();
  const [q, setQ] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [history, setHistory] = useState([]);
  const [timer, setTimer] = useState(12);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (finished) return;
    if (timer <= 0) submitTest();
    const interval = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer, finished]);

  const answer = (choice) => {
    if (finished) return;
    const isCorrect = choice === QUESTIONS[q].answer;
    setHistory(h => [...h, isCorrect ? 1 : 0]);

    setAttempts(a => a + 1);
    if (isCorrect) setCorrect(c => c + 1);
    if (q < QUESTIONS.length - 1) setQ(i => i + 1);
    else submitTest();
  };

  const submitTest = async () => {
    if (finished) return;
    setFinished(true);

    const logicConsistency = Number((correct / (attempts || 1)).toFixed(2));
    const improvementRate = history.length > 1
      ? Number((history[history.length - 1] - history[0]).toFixed(2))
      : 0;

    const token = localStorage.getItem("token")?.replace(/"/g,"");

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

  const cur = QUESTIONS[q];

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="flex justify-between mb-6">
          <button onClick={() => navigate("/dashboard")} className="text-indigo-600 font-semibold">← Back</button>
          <span className="text-lg font-bold">⏱ {timer}s</span>
        </div>

        <div className="bg-white max-w-xl mx-auto p-8 rounded-xl shadow text-center">
          <h1 className="text-2xl font-bold mb-4">Logical Reasoning Test</h1>

          <div className="mb-6">
            {cur.premises.map((p, i) => (
              <p key={i} className="text-lg">{p}</p>
            ))}
            <p className="mt-4 font-semibold">Conclusion:</p>
            <p className="italic">{cur.conclusion}</p>
          </div>

          {!finished && (
            <div className="grid grid-cols-3 gap-4">
              <button onClick={() => answer("true")} className="bg-green-500 text-white py-2 rounded">True</button>
              <button onClick={() => answer("false")} className="bg-red-500 text-white py-2 rounded">False</button>
              <button onClick={() => answer("cannot")} className="bg-gray-500 text-white py-2 rounded">Cannot Determine</button>
            </div>
          )}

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
