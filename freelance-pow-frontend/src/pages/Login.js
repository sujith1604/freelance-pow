import React, { useState } from "react";
import API from "../api";
import { useNavigate } from "react-router-dom";

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e?.preventDefault();
    if (!form.email || !form.password) {
      setError("All fields are required");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await API.post("/auth/login", form);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("userId", res.data.userId);
      localStorage.setItem("role", res.data.role);
      if (res.data.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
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
        className="hide-mobile"
      >
        <div
          style={{ cursor: "pointer", marginBottom: "40px" }}
          onClick={() => navigate("/")}
        >
          <span
            style={{ fontSize: "32px", fontWeight: 800, color: "#fff" }}
          >
            Freelance
            <span style={{ color: "#1DBF73" }}>POW</span>
          </span>
        </div>
        <h2 style={{ fontSize: "26px", fontWeight: 700, margin: "0 0 16px", textAlign: "center" }}>
          The marketplace for<br />verified freelancers
        </h2>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: "15px", textAlign: "center", lineHeight: 1.7 }}>
          Every freelancer's work is verified<br />on-chain using Proof-of-Work.
        </p>
        {[
          "✅ Blockchain-verified deliverables",
          "💳 Secure escrow payments",
          "⭐ Transparent reputation scores",
        ].map((item) => (
          <div
            key={item}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginTop: "14px",
              fontSize: "14px",
              color: "rgba(255,255,255,0.85)",
            }}
          >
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
          <div
            style={{ cursor: "pointer", textAlign: "center", marginBottom: "24px" }}
            onClick={() => navigate("/")}
          >
            <span style={{ fontSize: "22px", fontWeight: 800 }}>
              Freelance<span style={{ color: "#1DBF73" }}>POW</span>
            </span>
          </div>

          <h1 className="fv-auth-title">Sign in to your account</h1>
          <p className="fv-auth-sub">Welcome back! Please enter your details.</p>

          <form onSubmit={handleLogin}>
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
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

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
              {loading ? "Signing in…" : "Continue"}
            </button>
          </form>

          <div className="fv-divider">or</div>

          <p style={{ textAlign: "center", fontSize: "14px", color: "#74767e" }}>
            Don't have an account?{" "}
            <span
              style={{ color: "#1DBF73", fontWeight: 600, cursor: "pointer" }}
              onClick={() => navigate("/register")}
            >
              Join FreelancePOW
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;