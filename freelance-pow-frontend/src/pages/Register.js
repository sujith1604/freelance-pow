import React, { useState } from "react";
import API from "../api";
import { useNavigate } from "react-router-dom";

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", jobTitle: "", role: "user" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setError("All fields are required");
      return;
    }
    try {
      setLoading(true);
      setError("");
      await API.post("/auth/register", form);
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fv-auth-page">
      {/* Left panel */}
      <div
        style={{
          flex: 1,
          background: "linear-gradient(135deg, #1a5c4a, #13544e)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "60px",
          color: "#fff",
        }}
      >
        <div style={{ cursor: "pointer", marginBottom: "40px" }} onClick={() => navigate("/")}>
          <span style={{ fontSize: "32px", fontWeight: 800, color: "#fff" }}>
            Freelance<span style={{ color: "#1DBF73" }}>POW</span>
          </span>
        </div>
        <h2 style={{ fontSize: "26px", fontWeight: 700, margin: "0 0 16px", textAlign: "center" }}>
          Success starts here
        </h2>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: "15px", textAlign: "center", lineHeight: 1.7 }}>
          Join thousands of verified freelancers<br />and clients growing their businesses.
        </p>
        {[
          "🎯 Find the perfect service",
          "🔗 Blockchain proof of work",
          "💬 Direct secure messaging",
          "⭐ Verified talent & payments",
        ].map((item) => (
          <div key={item} style={{ marginTop: "14px", fontSize: "14px", color: "rgba(255,255,255,0.85)" }}>
            {item}
          </div>
        ))}
      </div>

      {/* Right panel */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 24px",
          background: "#f5f5f5",
        }}
      >
        <div className="fv-auth-card">
          <div style={{ cursor: "pointer", textAlign: "center", marginBottom: "24px" }} onClick={() => navigate("/")}>
            <span style={{ fontSize: "22px", fontWeight: 800 }}>
              Freelance<span style={{ color: "#1DBF73" }}>POW</span>
            </span>
          </div>

          <h1 className="fv-auth-title">Create your account</h1>
          <p className="fv-auth-sub">It's free and takes less than 1 minute.</p>

          <form onSubmit={handleSubmit}>
            <div className="fv-form-group">
              <label className="fv-label">I want to...</label>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, role: "user" })}
                  style={{
                    flex: 1, padding: "10px", borderRadius: "6px", fontSize: "14px", fontWeight: 600, cursor: "pointer", transition: "all 0.2s",
                    border: form.role === "user" ? "2px solid #1DBF73" : "1px solid #dadbdd",
                    background: form.role === "user" ? "#f0fdf6" : "#fff",
                    color: form.role === "user" ? "#1DBF73" : "#74767e"
                  }}
                >
                  🔍 Hire talent (Client)
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, role: "freelancer" })}
                  style={{
                    flex: 1, padding: "10px", borderRadius: "6px", fontSize: "14px", fontWeight: 600, cursor: "pointer", transition: "all 0.2s",
                    border: form.role === "freelancer" ? "2px solid #1DBF73" : "1px solid #dadbdd",
                    background: form.role === "freelancer" ? "#f0fdf6" : "#fff",
                    color: form.role === "freelancer" ? "#1DBF73" : "#74767e"
                  }}
                >
                  💼 Sell services (Freelancer)
                </button>
              </div>
            </div>

            <div className="fv-form-group">
              <label className="fv-label">Full Name</label>
              <input
                className="fv-input"
                placeholder="John Doe"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="fv-form-group">
              <label className="fv-label">Email Address</label>
              <input
                type="email"
                className="fv-input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="fv-form-group">
              <label className="fv-label">Password</label>
              <input
                type="password"
                className="fv-input"
                placeholder="Min 8 chars, uppercase, number"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            {form.role === "freelancer" && (
              <div className="fv-form-group">
                <label className="fv-label">What do you do? <span style={{ color: "#aaa", fontWeight: 400 }}>(optional)</span></label>
                <input
                  className="fv-input"
                  placeholder="e.g. React Developer, Logo Designer..."
                  value={form.jobTitle}
                  onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                />
              </div>
            )}

            {error && (
              <div
                style={{
                  background: "#fdecea",
                  border: "1px solid #f5c6c6",
                  borderRadius: "6px",
                  padding: "10px 14px",
                  color: "#c62828",
                  fontSize: "13px",
                  marginBottom: "16px",
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="fv-btn fv-btn-green"
              disabled={loading}
              style={{ width: "100%", padding: "12px", fontSize: "15px", marginTop: "4px" }}
            >
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>

          <p style={{ textAlign: "center", fontSize: "12px", color: "#aaa", marginTop: "14px" }}>
            By joining, you agree to our Terms of Service and Privacy Policy.
          </p>

          <div className="fv-divider">already a member?</div>

          <p style={{ textAlign: "center", fontSize: "14px", color: "#74767e" }}>
            <span
              style={{ color: "#1DBF73", fontWeight: 600, cursor: "pointer" }}
              onClick={() => navigate("/login")}
            >
              Sign in here
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;