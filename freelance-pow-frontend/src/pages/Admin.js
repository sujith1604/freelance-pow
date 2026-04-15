import React, { useEffect, useState } from "react";
import API from "../api";
import getSocket from "../socket";
import { useNavigate } from "react-router-dom";

function Admin() {
  const navigate = useNavigate();
  const [works, setWorks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("users");

  const fetchWorks = async () => {
    try {
      const res = await API.get("/admin/works");
      setWorks(res.data);
      setLoading(false);
    } catch (err) {
      console.log(err.response?.data || err.message);
      alert("Unauthorized or error");
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await API.get("/auth/users");
      setUsers(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchWorks();
    fetchUsers();

    const socket = getSocket();

    socket.on("userDeleted", (id) => {
      setUsers((prev) => prev.filter((u) => u._id !== id));
    });

    socket.on("newWork", (work) => {
      setWorks((prev) => [work, ...prev]);
    });

    socket.on("userUpdated", (data) => {
      setUsers((prev) =>
        prev.map((u) =>
          u._id === data.userId
            ? { ...u, reputationScore: data.reputationScore }
            : u
        )
      );
    });

    return () => {
      socket.off("userDeleted");
      socket.off("newWork");
      socket.off("userUpdated");
    };
  }, []);

  const updateStatus = async (id, action) => {
    try {
      await API.put(`/admin/work/${id}/${action}`);
      fetchWorks();
    } catch (err) {
      alert("Action failed");
    }
  };

  const deleteWork = async (id) => {
    if (!window.confirm("Delete this work permanently?")) return;
    try {
      await API.delete(`/admin/work/${id}`);
      fetchWorks();
    } catch (err) {
      alert("Delete failed");
    }
  };

  const resetWork = async (id) => {
    if (!window.confirm("Reset this work to pending?")) return;
    try {
      await API.put(`/admin/work/${id}/reset`);
      fetchWorks();
    } catch (err) {
      alert("Reset failed");
    }
  };

  const deleteUser = async (id) => {
    if (!window.confirm("Delete this user permanently?")) return;
    try {
      await API.delete(`/auth/user/${id}`);
      fetchUsers();
    } catch (err) {
      alert("Delete user failed");
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f5f5" }}>
        <div style={{ fontSize: "24px", color: "#74767e" }}>Loading Admin Panel...</div>
      </div>
    );
  }

  const statusCls = {
    verified: "fv-badge fv-badge-green",
    pending:  "fv-badge fv-badge-yellow",
    rejected: "fv-badge fv-badge-blue", // Reusing the blue badge for rejected here or styling custom
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f5f5f5", fontFamily: "Inter, sans-serif" }}>
      
      {/* ── NAVBAR ── */}
      <nav className="fv-nav">
        <span className="fv-logo" style={{ cursor: "pointer" }} onClick={() => navigate("/")}>
          Freelance<span>POW</span>
          <span style={{ fontSize: "11px", backgroundColor: "#ffb33e", color: "#fff", padding: "2px 6px", borderRadius: "10px", marginLeft: "8px", verticalAlign: "middle" }}>
            ADMIN
          </span>
        </span>
        <div style={{ flex: 1 }} />
        <button className="fv-btn fv-btn-ghost" onClick={() => navigate("/")}>Home</button>
        <button className="fv-btn fv-btn-ghost" onClick={logout} style={{ color: "#c62828" }}>Logout</button>
      </nav>

      {/* ── LAYOUT ── */}
      <div className="fv-dash-layout">
        <aside className="fv-sidebar">
          <div style={{ padding: "16px 24px 8px", fontSize: "11px", fontWeight: 700, color: "#74767e", textTransform: "uppercase", letterSpacing: "0.8px" }}>
            Management
          </div>
          <div
            className={`fv-sidebar-item ${activeTab === "users" ? "active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            <span style={{ fontSize: "18px" }}>👥</span>
            <span>Users ({users.length})</span>
          </div>
          <div
            className={`fv-sidebar-item ${activeTab === "works" ? "active" : ""}`}
            onClick={() => setActiveTab("works")}
          >
            <span style={{ fontSize: "18px" }}>📋</span>
            <span>Submitted Works ({works.length})</span>
          </div>
        </aside>

        <main className="fv-main-content">
          
          {/* USERS TAB */}
          {activeTab === "users" && (
            <div className="fade-up">
              <h2 style={{ fontSize: "22px", fontWeight: 700, color: "#222325", marginBottom: "20px" }}>
                Manage Users
              </h2>
              
              <div style={{ display: "grid", gap: "16px", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))" }}>
                {users.map((user) => (
                  <div key={user._id} className="fv-panel" style={{ marginBottom: 0, display: "flex", gap: "14px", alignItems: "center" }}>
                    <img
                      src={user.profilePic ? `http://localhost:3001${user.profilePic}` : "https://via.placeholder.com/50"}
                      style={{ width: 50, height: 50, borderRadius: "50%", objectFit: "cover", border: "1px solid #dadbdd" }}
                      alt={user.name}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 700, fontSize: "15px", margin: "0 0 2px", color: "#222325", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {user.name || "Unknown"}
                      </p>
                      <p style={{ fontSize: "13px", color: "#74767e", margin: "0 0 4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {user.email}
                      </p>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <span style={{ fontSize: "12px", background: "#f5f5f5", padding: "2px 6px", borderRadius: "4px", color: "#404145" }}>
                          ⭐ {user.reputationScore || 0}
                        </span>
                        <span style={{ fontSize: "12px", color: "#74767e" }}>
                          {user.jobTitle || "Freelancer"}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => deleteUser(user._id)}
                      style={{ background: "#fdecea", color: "#c62828", border: "none", padding: "8px 12px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontWeight: 600 }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WORKS TAB */}
          {activeTab === "works" && (
            <div className="fade-up">
              <h2 style={{ fontSize: "22px", fontWeight: 700, color: "#222325", marginBottom: "20px" }}>
                Review Works
              </h2>

              {works.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px", color: "#74767e", background: "#fff", border: "1px solid #dadbdd", borderRadius: "8px" }}>
                  No submitted works found.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {works.map((work) => (
                    <div key={work._id} className="fv-panel" style={{ marginBottom: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
                        <div>
                          <p style={{ fontSize: "13px", color: "#74767e", margin: "0 0 4px" }}>
                            Submitted by <strong>{work.userId?.email || "Unknown User"}</strong>
                          </p>
                          <p style={{ fontWeight: 600, fontSize: "15px", color: "#222325", margin: 0 }}>
                            {work.content}
                          </p>
                        </div>
                        <span className={statusCls[work.status] || "fv-badge"}>
                          {work.status.toUpperCase()}
                        </span>
                      </div>

                      <div style={{ background: "#f9fafb", padding: "12px", borderRadius: "6px", marginBottom: "16px", fontSize: "13px", color: "#404145" }}>
                        <div style={{ marginBottom: "6px" }}>
                          <strong style={{ color: "#74767e" }}>Hash:</strong> <code style={{ wordBreak: "break-all" }}>{work.hash}</code>
                        </div>
                        {work.similarityScore !== undefined && (
                          <div style={{ marginBottom: "6px" }}>
                            <strong style={{ color: "#74767e" }}>Similarity Score:</strong> {work.similarityScore}%
                          </div>
                        )}
                        {work.proofLink && (
                          <div style={{ marginBottom: "6px" }}>
                            <strong style={{ color: "#74767e" }}>Proof Link:</strong>{" "}
                            <a href={work.proofLink} target="_blank" rel="noopener noreferrer" style={{ color: "#1DBF73", textDecoration: "none" }}>
                              View Reference ↗
                            </a>
                          </div>
                        )}
                        <div style={{ color: "#aaa", fontSize: "12px", marginTop: "8px" }}>
                          Submitted: {new Date(work.createdAt).toLocaleString()}
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", borderTop: "1px solid #f0f0f0", paddingTop: "16px" }}>
                        <button
                          onClick={() => updateStatus(work._id, "approve")}
                          className="fv-btn fv-btn-green"
                          style={{ padding: "6px 14px", fontSize: "13px" }}
                        >
                          ✅ Approve
                        </button>
                        <button
                          onClick={() => updateStatus(work._id, "reject")}
                          style={{ background: "#c62828", color: "#fff", border: "none", borderRadius: "4px", padding: "6px 14px", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}
                        >
                          ❌ Reject
                        </button>
                        <button
                          onClick={() => resetWork(work._id)}
                          style={{ background: "#ffb33e", color: "#fff", border: "none", borderRadius: "4px", padding: "6px 14px", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}
                        >
                          🔄 Reset
                        </button>
                        <button
                          onClick={() => deleteWork(work._id)}
                          style={{ background: "#222325", color: "#fff", border: "none", borderRadius: "4px", padding: "6px 14px", fontSize: "13px", fontWeight: 600, cursor: "pointer", marginLeft: "auto" }}
                        >
                          🗑 Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

export default Admin;