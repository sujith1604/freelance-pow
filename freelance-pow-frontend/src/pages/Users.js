import React, { useEffect, useState, useCallback } from "react";
import API from "../api";
import { useNavigate, useLocation } from "react-router-dom";
import { calculateReputationScore } from "../utils/reputation";

const CATEGORIES = [
  { label: "All",       type: "" },
  { label: "Developers", type: "developer" },
  { label: "Designers",  type: "designer"  },
  { label: "Writers",    type: "writer"    },
  { label: "Video",      type: "video"     },
];

function Users() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUserId = localStorage.getItem("userId");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/auth/users");
      const query = new URLSearchParams(location.search);
      const type   = query.get("type")?.toLowerCase();
      const search = query.get("search")?.trim().toLowerCase();

      let filtered = res.data;
      if (type) {
        filtered = filtered.filter((u) =>
          (u.jobTitle || "").toLowerCase().includes(type)
        );
      }
      if (search) {
        filtered = filtered.filter((u) => {
          const t = `${u.name || ""} ${u.email || ""} ${u.jobTitle || ""}`.toLowerCase();
          return t.includes(search);
        });
      }
      setUsers(filtered);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }, [location.search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const getInitial = (name) => (name ? name[0].toUpperCase() : "?");
  const currentType = new URLSearchParams(location.search).get("type") || "";

  return (
    <div style={{ minHeight: "100vh", background: "#f5f5f5" }}>

      {/* ── NAVBAR ── */}
      <nav className="fv-nav">
        <span className="fv-logo" style={{ cursor: "pointer" }} onClick={() => navigate("/")}>
          Freelance<span>POW</span>
        </span>
        <div style={{ flex: 1 }} />
        <button className="fv-btn fv-btn-ghost" onClick={() => navigate("/")}>Home</button>
        <button className="fv-btn fv-btn-green" onClick={() => navigate("/dashboard")}>Dashboard</button>
      </nav>

      {/* ── PAGE HEADER ── */}
      <div style={{ background: "#fff", borderBottom: "1px solid #dadbdd", padding: "28px 32px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <h1 style={{ fontSize: "24px", fontWeight: 700, margin: "0 0 6px", color: "#222325" }}>
            Find Freelancers
          </h1>
          <p style={{ color: "#74767e", fontSize: "14px", margin: 0 }}>
            {users.length} freelancers available
          </p>

          {/* Category filters */}
          <div style={{ display: "flex", gap: "8px", marginTop: "16px", flexWrap: "wrap" }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.type}
                onClick={() =>
                  navigate(cat.type ? `/users?type=${cat.type}` : "/users")
                }
                style={{
                  padding: "6px 16px",
                  borderRadius: "20px",
                  border: "1.5px solid",
                  fontSize: "13px",
                  fontWeight: 500,
                  cursor: "pointer",
                  transition: "all 0.15s",
                  background: currentType === cat.type ? "#1DBF73" : "#fff",
                  borderColor: currentType === cat.type ? "#1DBF73" : "#dadbdd",
                  color: currentType === cat.type ? "#fff" : "#404145",
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── FREELANCERS GRID ── */}
      <div style={{ padding: "32px", maxWidth: 1280, margin: "0 auto" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#74767e" }}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>⏳</div>
            Loading freelancers...
          </div>
        ) : users.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#74767e" }}>
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>🔍</div>
            <h3 style={{ fontWeight: 600, color: "#222325" }}>No freelancers found</h3>
            <p style={{ marginTop: "8px" }}>Try a different search or category</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px" }}>
            {users.map((user) => {
              const isCurrentUser = currentUserId === user._id;
              const reputation = calculateReputationScore({
                user,
                works: [],
                reviews: [],
                hasGig: false,
              });
              return (
                <div key={user._id} className="fv-user-card fade-up">
                  {/* Top: avatar + info */}
                  <div className="fv-user-card-top">
                    {user.profilePic ? (
                      <img
                        src={`http://localhost:3001${user.profilePic}`}
                        alt={user.name}
                        className="fv-user-avatar-lg"
                      />
                    ) : (
                      <div className="fv-user-avatar-placeholder">
                        {getInitial(user.name)}
                      </div>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: "15px", color: "#222325", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {user.name}
                      </div>
                      <div style={{ fontSize: "13px", color: "#74767e", marginTop: "2px" }}>
                        {user.jobTitle || "Freelancer"}
                      </div>
                      <span className={`fv-badge fv-badge-${reputation.tier.tone}`} style={{ marginTop: "6px", display: "inline-flex" }}>
                        {reputation.tier.label}
                      </span>
                    </div>
                  </div>

                  {/* Rating row */}
                  <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                    <span className="fv-stars">★★★★★</span>
                    <span className="fv-rating-num">{(user.avgRating || 5).toFixed(1)}</span>
                    <span className="fv-rating-text">({user.reviewCount || 0} reviews)</span>
                  </div>

                  {/* Reputation */}
                  <div style={{ fontSize: "12px", color: "#74767e" }}>
                    🏆 Live Reputation Score: <strong style={{ color: "#222325" }}>{reputation.score}</strong>
                  </div>
                  <div>
                    <div style={{ height: "7px", background: "#eef0f2", borderRadius: "999px", overflow: "hidden", marginBottom: "6px" }}>
                      <div style={{ width: `${reputation.progress}%`, height: "100%", background: "linear-gradient(90deg, #1DBF73, #19a463)" }} />
                    </div>
                    <div style={{ fontSize: "11px", color: "#8a8f98" }}>
                      {reputation.nextMilestone
                        ? `${Math.max(reputation.nextMilestone - reputation.score, 0)} points to next reputation milestone`
                        : "Highest visible milestone"}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                    {isCurrentUser ? (
                      <div style={{ width: "100%", textAlign: "center", padding: "10px 12px", background: "#f9fafb", border: "1px solid #e9ecef", borderRadius: "8px", fontSize: "12px", color: "#74767e", fontWeight: 600 }}>
                        This is your profile
                      </div>
                    ) : (
                      <>
                        <button
                          className="fv-btn fv-btn-outline"
                          style={{ flex: 1, justifyContent: "center" }}
                          onClick={() => navigate(`/chat/${user._id}`)}
                        >
                          💬 Message
                        </button>
                        <button
                          className="fv-btn fv-btn-green"
                          style={{ flex: 1, justifyContent: "center" }}
                          onClick={() => navigate(`/order/${user._id}`)}
                        >
                          Hire
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    className="fv-btn fv-btn-ghost"
                    style={{ width: "100%", justifyContent: "center", fontSize: "13px" }}
                    onClick={() => navigate(`/profile/${user._id}`)}
                  >
                    👤 View Full Profile
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Users;
