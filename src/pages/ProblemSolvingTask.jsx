import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import axios from "axios";

const API = "http://127.0.0.1:8000/submit-result";

const SHAPES = ["●","▲","■"];
const COLORS = ["red","blue","green"];
const COUNTS = [1,2,3];

const randomCard = () => ({
  shape: SHAPES[Math.floor(Math.random()*3)],
  color: COLORS[Math.floor(Math.random()*3)],
  count: COUNTS[Math.floor(Math.random()*3)]
});

export default function ProblemSolvingTask() {
  const navigate = useNavigate();
  const [rule, setRule] = useState("color");
  const [target, setTarget] = useState(randomCard());
  const [options, setOptions] = useState([randomCard(), randomCard(), randomCard()]);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [timer, setTimer] = useState(12);
  const [finished, setFinished] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => changeSet(), []);

  useEffect(() => {
    if (finished) return;
    if (timer <= 0) submitTest();
    const interval = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer, finished]);

  const changeSet = () => {
    setTarget(randomCard());
    setOptions([randomCard(), randomCard(), randomCard()]);
  };

  const match = (a, b) => a[rule] === b[rule];

  const choose = (card) => {
    if (finished) return;

    const isCorrect = match(card, target);
    setHistory(h => [...h, isCorrect ? 1 : 0]);

    setAttempts(a => a + 1);
    if (isCorrect) setCorrect(c => c + 1);

    if ((attempts + 1) % 4 === 0) {
      setRule(r => r === "color" ? "shape" : r === "shape" ? "count" : "color");
    }

    changeSet();
  };

  const submitTest = async () => {
    if (finished) return;
    setFinished(true);

    const efficiency = Number((correct / (attempts || 1)).toFixed(2));
    const avg = history.reduce((a,b)=>a+b,0) / (history.length || 1);
    const variance = Number(
      (history.map(x => Math.pow(x-avg,2)).reduce((a,b)=>a+b,0) / (history.length || 1)).toFixed(2)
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

      setTimeout(() => navigate("/insights"), 1500);
    } catch (err) {
      alert("Failed to save Problem Solving test");
      console.error(err);
    }
  };

  return (
    <>
      <Navbar/>
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="flex justify-between mb-6">
          <button onClick={() => navigate("/dashboard")} className="text-indigo-600 font-semibold">← Back</button>
          <span className="text-lg font-bold">⏱ {timer}s</span>
        </div>

        <div className="bg-white max-w-xl mx-auto p-8 rounded-xl shadow text-center">
          <h1 className="text-2xl font-bold mb-6">Card Sorting Task</h1>

          <p className="mb-2">Target Card</p>
          <div className="mb-6">
            <span style={{color:target.color}} className="text-3xl">
              {target.shape.repeat(target.count)}
            </span>
          </div>

          <p className="mb-2">Choose Matching Card</p>
          <div className="flex justify-around">
            {options.map((o,i)=>(
              <div key={i} onClick={()=>choose(o)} className="cursor-pointer border p-4 rounded">
                <span style={{color:o.color}} className="text-2xl">
                  {o.shape.repeat(o.count)}
                </span>
              </div>
            ))}
          </div>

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
