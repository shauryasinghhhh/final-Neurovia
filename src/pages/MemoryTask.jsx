import { useState, useEffect, useRef } from "react";

import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import axios from "axios";
const START_API = "http://127.0.0.1:8000/start-test";
const DROP_API = "http://127.0.0.1:8000/drop-test";
const SUBMIT_API = "http://127.0.0.1:8000/submit-result";






// const SENTENCES = [
//   { text: "She finished the report before the meeting started.", last: "started" },
//   { text: "He locked the door after leaving the office.", last: "office" },
//   { text: "They booked the tickets using their credit card.", last: "card" },
//   { text: "The manager approved the budget yesterday.", last: "yesterday" },
//   { text: "She saved the file before shutting down.", last: "down" }
// ];


export default function MemoryTask() {
  const navigate = useNavigate();

  const [sentences, setSentences] = useState([]);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [phase, setPhase] = useState("read");
  const [timer, setTimer] = useState(20);
  const [finished, setFinished] = useState(false);

  const hasSubmitted = useRef(false);
  const startedRef = useRef(false);   // ✅ keep all hooks together

  // ✅ AFTER ALL HOOKS
 

  

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
  
    const token = localStorage.getItem("token")?.replace(/"/g, "");
  
    const init = async () => {
      try {
        // start test (same as before)
        await axios.post(
          START_API,
          { test_type: "memory" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
  
        // 🔥 NEW → fetch regenerative sentences
        const res = await axios.get(
          "http://127.0.0.1:8000/task/memory",
          { headers: { Authorization: `Bearer ${token}` } }
        );
  
        setSentences(res.data.sentences);
      } catch (err) {
        console.error("Failed to load memory task", err);
      }
    };
  
    init();
  
    return () => {
      if (!hasSubmitted.current) {
        axios.post(
          DROP_API,
          { test_type: "memory" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
    };
  }, []);
  

  

useEffect(() => {
  if (finished || phase !== "recall") return;

  if (timer <= 0) {
    submitRecall();
    return;
  }

  const interval = setInterval(() => setTimer(t => t - 1), 1000);
  return () => clearInterval(interval);
}, [timer, finished, phase]);


  const next = () => {
    if (step < sentences.length - 1)
 {
      setStep(s => s + 1);
    } else {
      setPhase("recall");
      setTimer(20);
    }
  };



  const submitRecall = async () => {
    if (hasSubmitted.current) return;
    hasSubmitted.current = true;
  
    if (finished) return;
    setFinished(true);
  

    let correct = 0;
    answers.forEach((a, i) => {
      if (a && a.toLowerCase() === sentences[i]?.last)correct++;
 
    });

    const total = sentences.length;
    const duration = (20 - timer) * 1000;
    const token = localStorage.getItem("token")?.replace(/"/g, "");


    try {
      const recallDrop = (total - correct) / total;
const learningRate = correct / total;

await axios.post(
  SUBMIT_API,

  {
    test_type: "memory",
    score: correct,
    total: total,
    duration_ms: duration,
    recall_drop: recallDrop,
    learning_rate: learningRate
  },

        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTimeout(() => navigate("/insights"), 1500);
    } catch (err) {
      alert("Failed to save memory test");
      console.error(err);
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="flex justify-between items-center mb-6">
          <button onClick={() => navigate("/dashboard")} className="text-indigo-600 font-semibold">
            ← Back
          </button>
          <span className="text-lg font-bold">⏱ {timer}s</span>
        </div>

        <div className="bg-white max-w-xl mx-auto p-8 rounded-xl shadow">
          <h1 className="text-2xl font-bold mb-4">Working Memory Assessment</h1>

          {phase === "read" && (
            <>
              <p className="text-lg mb-6">{sentences[step]?.text}</p>

              <button onClick={next} className="bg-indigo-600 text-white px-6 py-2 rounded">
                Next
              </button>
            </>
          )}

          {phase === "recall" && !finished && (
            <>
              <p className="mb-4">Type the last word of each sentence:</p>
              {sentences.map((_, i) => (
                <input
                  key={i}
                  onChange={e => {
                    const arr = [...answers];
                    arr[i] = e.target.value;
                    setAnswers(arr);
                  }}
                  className="border p-2 rounded w-full mb-2"
                />
              ))}
              <button onClick={submitRecall} className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded">
                Submit
              </button>
            </>
          )}

          {finished && (
            <p className="text-xl font-semibold text-center text-green-600">
              Test Completed ✔ Redirecting...
            </p>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}
