import { useState, useEffect, useRef } from "react";

import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import axios from "axios";



const START_API = "http://127.0.0.1:8000/start-test";
const DROP_API = "http://127.0.0.1:8000/drop-test";

const API = "http://127.0.0.1:8000/submit-result";
// const SYMBOLS = ["△","○","■","◆","✚"];
// const TARGETS = ["■","◆"];
// const SIZE = 6;

export default function AttentionTask() {
  const navigate = useNavigate();
  const [grid, setGrid] = useState([]);
  const [clicked, setClicked] = useState([]);
  const [timer, setTimer] = useState(12);
  const [finished, setFinished] = useState(false);
  const [targets, setTargets] = useState([]);
  const startedRef = useRef(false);
  const [size, setSize] = useState(6);


  // useEffect(() => {
  //   generateGrid();
  
  //   const token = localStorage.getItem("token")?.replace(/"/g,"");
  
  //   axios.post(
  //     START_API,
  //     { test_type: "attention" },
  //     { headers: { Authorization: `Bearer ${token}` } }
  //   );
  
  //   return () => {
  //     // drop ONLY if not finished
  //     if (!finished) {
  //       axios.post(
  //         DROP_API,
  //         { test_type: "attention" },
  //         { headers: { Authorization: `Bearer ${token}` } }
  //       );
  //     }
  //   };
  // }, []);
  useEffect(() => {
    // ✅ prevent double start in React StrictMode
    if (startedRef.current) return;
    startedRef.current = true;
  
    const token = localStorage.getItem("token")?.replace(/"/g,"");
  
  
    const init = async () => {
      await axios.post(
        START_API,
        { test_type: "attention" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
  
      // 🔥 fetch regenerative grid
      const res = await axios.get(
        "http://127.0.0.1:8000/task/attention",
        { headers: { Authorization: `Bearer ${token}` } }
      );
  
      setGrid(res.data.grid);
      setTargets(res.data.targets);
      setSize(res.data.size);
    };
  
    init();
  
    return () => {
      if (!finished) {
        axios.post(
          DROP_API,
          { test_type: "attention" },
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

  // const generateGrid = () => {
  //   const arr = Array(SIZE * SIZE)
  //     .fill()
  //     .map(() => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
  //   setGrid(arr);
  // };

  const handleClick = (i) => {
    if (finished || clicked.includes(i)) return;
    setClicked(c => [...c, i]);
  };

  const submitTest = async () => {
    if (finished) return;
    setFinished(true);

    let hits = 0, misses = 0;

    grid.forEach((v, i) => {
      if (targets.includes(v)
      && clicked.includes(i)) hits++;
      if (targets.includes(v) && !clicked.includes(i)) misses++;
    });

    const token = localStorage.getItem("token")?.replace(/"/g,"");

    try {
      await axios.post(
        API,
        {
          test_type: "attention",
          score: hits,
          total: hits + misses,
          duration_ms: (12 - timer) * 1000,
          focus_stability: Number((hits / (hits + misses || 1)).toFixed(2)),
          distraction_rate: Number((misses / (hits + misses || 1)).toFixed(2))
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTimeout(() => navigate("/insights"), 1500);
    } catch (err) {
      alert("Error saving Attention test");
      console.error(err);
    }
  };
  if (grid.length === 0) return <div className="pt-28 text-center">Loading task...</div>;


  return (
    <>
      <Navbar/>
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="flex justify-between mb-6">
          <button onClick={() => navigate("/dashboard")} className="text-indigo-600 font-semibold">← Back</button>
          <span className="text-lg font-bold">⏱ {timer}s</span>
        </div>

        <div className="bg-white max-w-xl mx-auto p-8 rounded-xl shadow text-center">
          <h1 className="text-2xl font-bold mb-4">Symbol Cancellation Task</h1>
          <p className="mb-4">Click all <b>■</b> and <b>◆</b> symbols</p>

          <div className="grid grid-cols-6 gap-3 justify-center">
            {grid.map((s, i) => (
              <div
                key={i}
                onClick={() => handleClick(i)}
                className={`w-12 h-12 flex items-center justify-center border rounded cursor-pointer 
                ${clicked.includes(i) ? "bg-indigo-200" : ""}`}
              >
                {s}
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
