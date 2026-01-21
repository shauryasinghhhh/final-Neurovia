import { useState } from "react";
import { useNavigate } from "react-router-dom";

const boxStyle = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: "10px",
  border: "1.8px solid #c7d2fe",
  backgroundColor: "#ffffff",
  fontSize: "15px",
  outline: "none",
};

const labelStyle = {
  fontSize: "13px",
  fontWeight: "500",
  color: "#374151",
  marginBottom: "6px",
  display: "block"
};

export default function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    age: "",
    gender: "Male",
    education_level: "UG",
    email: "",
    password: ""
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSignup = async () => {
    if (Object.values(form).some(v => v === "")) {
      alert("Please fill all fields");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      alert("Enter a valid email address");
      return;
    }

    if (!/^\d{10}$/.test(form.phone)) {
      alert("Phone number must be exactly 10 digits");
      return;
    }

    if (form.password.length < 6) {
      alert("Password must be at least 6 characters");
      return;
    }

    try {
      const res = await fetch("http://127.0.0.1:8000/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, age: Number(form.age) })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(typeof data.detail === "string" ? data.detail : "Invalid input data");
        return;
      }

      alert("Account created successfully!");
      navigate("/signin");

    } catch {
      alert("Backend not reachable");
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg,#eef2ff,#fdf2f8)", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ position: "relative", background: "#fff", padding: "48px 56px", borderRadius: "20px", width: "720px", boxShadow: "0 25px 60px rgba(0,0,0,0.12)" }}>

        {/* Back to Sign In */}
        <button
          onClick={() => navigate("/signin")}
          style={{
            position: "absolute",
            top: "24px",
            left: "28px",
            background: "none",
            border: "none",
            color: "#6366f1",
            fontSize: "14px",
            cursor: "pointer",
            fontWeight: "500"
          }}
        >
          ← Back to Sign In
        </button>

        <h2 style={{ fontSize: "30px", fontWeight: "600", textAlign: "center", marginBottom: "6px", color: "#111827" }}>
          Create Account
        </h2>
        <p style={{ textAlign: "center", fontSize: "13px", color: "#6b7280", marginBottom: "36px" }}>
          Begin your personalized cognitive journey
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: "28px", rowGap: "20px" }}>
          {["name","phone","age"].map((f,i)=>(
            <div key={i}>
              <label style={labelStyle}>{f==="name"?"Full Name":f==="phone"?"Phone Number":"Age"}</label>
              <input name={f} type={f==="age"?"number":"text"} onChange={handleChange} style={boxStyle} />
            </div>
          ))}

          <div style={{ display: "flex", gap: "20px" }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Gender</label>
              <select name="gender" onChange={handleChange} style={boxStyle}>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>

            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Education Level</label>
              <select name="education_level" onChange={handleChange} style={boxStyle}>
                <option>UG</option>
                <option>PG</option>
                <option>PhD</option>
              </select>
            </div>
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Email Address</label>
            <input name="email" onChange={handleChange} style={boxStyle} />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Password</label>
            <input type="password" name="password" onChange={handleChange} style={boxStyle} />
          </div>
        </div>

        <button
          onClick={handleSignup}
          style={{
            width: "100%",
            marginTop: "42px",
            padding: "14px",
            borderRadius: "12px",
            border: "none",
            background: "linear-gradient(to right,#6366f1,#8b5cf6)",
            color: "white",
            fontSize: "16px",
            fontWeight: "500",
            cursor: "pointer",
            boxShadow: "0 10px 25px rgba(99,102,241,0.35)"
          }}
        >
          Create Account
        </button>

      </div>
    </div>
  );
}
