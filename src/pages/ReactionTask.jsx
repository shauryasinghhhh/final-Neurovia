import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import axios from "axios";

const API = "http://127.0.0.1:8000/submit-result";

export default function ReactionTask() {
  const navigate = useNavigate();
  const [stimulus, setStimulus] = useState("LEFT");

  const [timer, setTimer] = useState(10);
  const [finished, setFinished] = useState(false);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [times, setTimes] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const lastTime = useRef(null);
  const hasSubmitted = useRef(false); // 🔒 HARD LOCK
  const hasStarted = useRef(false);


  // ---------- START TEST ----------
  useEffect(() => {
    if (hasStarted.current) return;   // 🔒 STRICT MODE GUARD
    hasStarted.current = true;
  
    const token = localStorage.getItem("token")?.replace(/"/g, "");
  
    axios.post(
      "http://127.0.0.1:8000/start-test",
      { test_type: "reaction" },
      { headers: { Authorization: `Bearer ${token}` } }
    ).catch(() => {});
  }, []);
  

  // ---------- DROP TEST ----------
  useEffect(() => {
    const handleDrop = () => {
      if (!hasSubmitted.current) {
        navigator.sendBeacon(
          "http://127.0.0.1:8000/drop-test",
          JSON.stringify({ test_type: "reaction" })
        );
      }
    };

    window.addEventListener("beforeunload", handleDrop);
    return () => window.removeEventListener("beforeunload", handleDrop);
  }, []);

  // ---------- INITIAL STIMULUS ----------
  useEffect(() => generateStimulus(), []);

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

  // ---------- AUTO SUBMIT ----------
  useEffect(() => {
    if (finished && !submitting && timer <= 0) {
      submitTest();
    }
  }, [finished]);

  const generateStimulus = () => {
    const s = Math.random() < 0.5 ? "LEFT" : "RIGHT";
    setStimulus(s);
    lastTime.current = Date.now();
  };

  // ---------- KEY HANDLER ----------
  useEffect(() => {
    const handleKey = e => {
      if (finished) return;
      if (e.key.toLowerCase() !== "f" && e.key.toLowerCase() !== "j") return;

      const now = Date.now();
      const reaction = now - lastTime.current;
      setTimes(t => [...t, reaction]);
      setAttempts(a => a + 1);

      if (
        (stimulus === "LEFT" && e.key.toLowerCase() === "f") ||
        (stimulus === "RIGHT" && e.key.toLowerCase() === "j")
      ) {
        setHits(h => h + 1);
      }

      generateStimulus();
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [stimulus, finished]);

  // ---------- SUBMIT ----------
  const submitTest = async () => {
    if (hasSubmitted.current) return;
    hasSubmitted.current = true;

    if (finished) return;
    setFinished(true);

    if (submitting) return;
    setSubmitting(true);

    const token = localStorage.getItem("token")?.replace(/"/g, "");

    try {
      const avgReactionTime =
        times.length > 0
          ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
          : 0;

      await axios.post(
        API,
        {
          test_type: "reaction",
          score: hits,
          total: attempts,
          reaction_times: times,
          duration_ms: avgReactionTime
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTimeout(() => {
        navigate("/insights", { replace: true });
      }, 500);

    } catch (err) {
      alert("Failed to save reaction test");
      console.error(err);

      hasSubmitted.current = false;
      setSubmitting(false);
      setFinished(false);
    }
  };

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

        <div className="bg-white max-w-xl mx-auto p-10 rounded-xl shadow text-center">
          <h1 className="text-2xl font-bold mb-4">
            Choice Reaction Time Test
          </h1>

          <p className="mb-6">
            Press <b>F</b> for LEFT &nbsp; | &nbsp; Press <b>J</b> for RIGHT
          </p>

          {!finished && (
            <div className="text-6xl font-bold">{stimulus}</div>
          )}

          {!finished && (
            <button
              onClick={submitTest}
              disabled={submitting}
              className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700"
            >
              {submitting ? "Submitting..." : "Submit Test"}
            </button>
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
