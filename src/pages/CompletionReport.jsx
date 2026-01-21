import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function CompletionReport() {
  const [data, setData] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("http://127.0.0.1:8000/completion_report")
      .then(res => res.json())
      .then(setData);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-8">

      <div className="flex justify-between items-center mb-6">
        <button
          onClick={() => navigate("/dashboard")}
          className="text-indigo-600 font-semibold"
        >
          ⬅ Back to Dashboard
        </button>

        <h2 className="text-2xl font-semibold">Test Completion Analytics</h2>
      </div>

      <table className="w-full border bg-white shadow rounded">
        <thead className="bg-slate-100">
          <tr>
            <th className="p-3">Test</th>
            <th className="p-3">Started</th>
            <th className="p-3">Completed</th>
            <th className="p-3">Drop %</th>
          </tr>
        </thead>
        <tbody>
          {data.map((r,i) => (
            <tr key={i} className="text-center border-t">
              <td className="p-3">{r.test}</td>
              <td className="p-3">{r.started}</td>
              <td className="p-3">{r.completed}</td>
              <td className="p-3 font-semibold text-red-600">{r.drop_off_percent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
