import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    age: "",
    gender: "",
    education_level: "",
    region: ""
  });

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("token")?.replace(/"/g, "");
      if (!token) return navigate("/signin");

      try {
        const res = await axios.get("http://127.0.0.1:8000/profile", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProfile(res.data);
      } catch {
        console.log("No profile data yet");
      }
    };
    fetchProfile();
  }, [navigate]);

  const handleSave = async () => {
    const token = localStorage.getItem("token")?.replace(/"/g, "");
    if (!token) return navigate("/signin");

    try {
      await axios.post("http://127.0.0.1:8000/profile", profile, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert("Profile saved successfully!");
    } catch {
      alert("Failed to save profile");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <div className="max-w-3xl mx-auto px-8 py-10">

        {/* 🔙 Back Button */}
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-6 text-indigo-600 hover:underline"
        >
          ← Back to Dashboard
        </button>

        <h2 className="text-3xl font-bold mb-6">
          Participant Profile
        </h2>

        <div className="bg-white rounded-2xl shadow p-8 space-y-4">
          <input
            className="w-full border p-3 rounded-lg"
            placeholder="Age"
            value={profile.age}
            onChange={e => setProfile({ ...profile, age: e.target.value })}
          />
          <input
            className="w-full border p-3 rounded-lg"
            placeholder="Gender"
            value={profile.gender}
            onChange={e => setProfile({ ...profile, gender: e.target.value })}
          />
          <input
            className="w-full border p-3 rounded-lg"
            placeholder="Education Level"
            value={profile.education_level}
            onChange={e => setProfile({ ...profile, education_level: e.target.value })}
          />
          <input
            className="w-full border p-3 rounded-lg"
            placeholder="Region"
            value={profile.region}
            onChange={e => setProfile({ ...profile, region: e.target.value })}
          />

          <button
            onClick={handleSave}
            className="w-full bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700"
          >
            Save Profile
          </button>
        </div>
      </div>
    </div>
  );
}
