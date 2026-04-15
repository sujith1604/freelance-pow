import React, { useEffect, useState, useCallback } from "react";
import API from "../api";
import { useNavigate } from "react-router-dom";
import getSocket from "../socket";
import { getReputationInsights } from "../utils/reputation";
import { extractOrders, normalizeGig, normalizeOrder, uniqueSkills } from "../utils/marketplace";


function Dashboard() {
  const navigate = useNavigate();
  const userId = localStorage.getItem("userId");
  const [userRole, setUserRole] = useState(localStorage.getItem("role") || "user");

  const sidebarItems = [
    { icon: "👤", label: "Profile", key: "profile" },
    ...(userRole === "freelancer"
      ? [
          { icon: "🚀", label: "Submit Work", key: "work" },
          { icon: "💼", label: "Create Gig", key: "gig" },
          { icon: "📋", label: "My Work History", key: "history" },
        ]
      : []),
    { icon: "🧾", label: "Orders", key: "orders" },
  ];

  const [activeTab, setActiveTab] = useState("profile");
  const [content, setContent] = useState("");
  const [proofLink, setProofLink] = useState("");
  const [works, setWorks] = useState([]);
  const [profilePic, setProfilePic] = useState(null);
  const [profilePicUrl, setProfilePicUrl] = useState(null);
  const [userName, setUserName] = useState("");
  const [userProfile, setUserProfile] = useState(null);
  const [gig, setGig] = useState({
    title: "",
    description: "",
    price: "",
    category: "",
    skills: "",
    thumbnail: "",
    packages: [
      { name: "Basic", description: "", price: "", deliveryDays: "3", revisions: "2", features: "" },
      { name: "Standard", description: "", price: "", deliveryDays: "2", revisions: "4", features: "" },
      { name: "Premium", description: "", price: "", deliveryDays: "1", revisions: "Unlimited", features: "" },
    ],
  });
  const [hasActiveGig, setHasActiveGig] = useState(false);
  const [activeGig, setActiveGig] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [orders, setOrders] = useState([]);
  const [toast, setToast] = useState("");
  const [msgNotif, setMsgNotif] = useState(null); // new message notification

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const fetchWorks = useCallback(async () => {
    try {
      if (!userId) return;
      const res = await API.get(`/work/${userId}`);
      setWorks(res.data);
    } catch (err) {
      console.log(err);
    }
  }, [userId]);

  const fetchOrders = useCallback(async () => {
    if (!userId) return;

    const endpoints = ["/orders", `/orders/user/${userId}`, "/orders/my-orders"];
    for (const endpoint of endpoints) {
      try {
        const res = await API.get(endpoint);
        const normalized = extractOrders(res.data)
          .map((order) => normalizeOrder(order, userId))
          .filter((order) => order.isBuyer || order.isSeller);
        if (normalized.length || endpoint === "/orders") {
          setOrders(normalized);
          return;
        }
      } catch (err) {
        continue;
      }
    }

    setOrders([]);
  }, [userId]);

  useEffect(() => {
    fetchWorks();
    const fetchProfile = async () => {
      try {
        const [userRes, gigRes, reviewRes] = await Promise.all([
          API.get(`/auth/user/${userId}`),
          API.get(`/gigs/${userId}`).catch(() => ({ data: null })),
          API.get(`/reviews/${userId}`).catch(() => ({ data: [] })),
        ]);
        setProfilePicUrl(userRes.data.profilePic);
        setUserName(userRes.data.name || "");
        setUserProfile(userRes.data);
        const normalizedGig = gigRes.data ? normalizeGig(gigRes.data) : null;
        setHasActiveGig(Boolean(normalizedGig?._id));
        setActiveGig(normalizedGig);
        setReviews(Array.isArray(reviewRes.data) ? reviewRes.data : []);
      } catch (err) {
        console.log(err);
      }
    };
    fetchProfile();
    fetchOrders();

    // 🔥 Join socket room to receive real-time message notifications
    const socket = getSocket();
    if (userId) {
      socket.emit("joinRoom", userId);
    }

    socket.on("newMessage", (msg) => {
      if (msg.receiverId === userId) {  // only notify if we're the receiver
        setMsgNotif(msg);
      }
    });

    return () => {
      socket.off("newMessage");
    };
  }, [fetchOrders, fetchWorks, userId]);

  const uploadProfilePic = async () => {
    if (!profilePic) { showToast("❌ Please select an image first"); return; }
    const formData = new FormData();
    formData.append("profilePic", profilePic);
    try {
      const res = await API.post("/auth/upload-profile-pic", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setProfilePicUrl(res.data.image);
      setProfilePic(null);
      showToast("✅ Profile picture updated!");
    } catch (err) {
      showToast(err.response?.data?.message || "❌ Upload failed");
    }
  };

  const submitWork = async () => {
    if (!content.trim()) { showToast("❌ Please enter work content"); return; }
    try {
      const res = await API.post("/work/submit", { userId, content, proofLink });
      setContent(""); setProofLink("");
      fetchWorks();
      const reviewStatus = res.data?.status ? ` (${res.data.status})` : "";
      showToast(`✅ Work submitted successfully${reviewStatus}!`);
      setActiveTab("history");
    } catch (err) {
      showToast(err.response?.data?.message || err.response?.data?.error || "❌ Error submitting work");
    }
  };

  const createGig = async () => {
    const parsedPrice = Number(gig.price);
    if (!gig.title.trim()) { showToast("❌ Title is required"); return; }
    if (!gig.description.trim()) { showToast("❌ Description is required"); return; }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) { showToast("❌ Enter a valid price"); return; }
    try {
      const packages = gig.packages.map((pkg, index) => {
        const amount = Number(pkg.price || (index === 0 ? parsedPrice : Math.round(parsedPrice * (1 + index * 0.6))));
        return {
          name: pkg.name,
          description: pkg.description || `${pkg.name} delivery package`,
          price: amount,
          deliveryDays: Number(pkg.deliveryDays || 1),
          revisions: pkg.revisions || "Unlimited",
          features: String(pkg.features || "")
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        };
      });

      await API.post("/gigs", {
        ...gig,
        price: parsedPrice,
        thumbnail: gig.thumbnail.trim(),
        skills: uniqueSkills(gig.skills),
        packages,
      });
      showToast("✅ Gig created successfully!");
      setGig({
        title: "",
        description: "",
        price: "",
        category: "",
        skills: "",
        thumbnail: "",
        packages: [
          { name: "Basic", description: "", price: "", deliveryDays: "3", revisions: "2", features: "" },
          { name: "Standard", description: "", price: "", deliveryDays: "2", revisions: "4", features: "" },
          { name: "Premium", description: "", price: "", deliveryDays: "1", revisions: "Unlimited", features: "" },
        ],
      });
      fetchOrders();
    } catch (err) {
      showToast(err.response?.data?.message || err.response?.data?.error || "❌ Error creating gig");
    }
  };

  const switchRole = async () => {
    const newRole = userRole === "freelancer" ? "user" : "freelancer";
    try {
      const res = await API.put(`/auth/user/${userId}/role`, { role: newRole });
      localStorage.setItem("role", res.data.role);
      if (res.data.token) {
         localStorage.setItem("token", res.data.token);
      }
      setUserRole(res.data.role);
      showToast(`✅ Switched to ${newRole === "freelancer" ? "Freelancer" : "Client"} mode!`);
      if (newRole === "user" && ["work", "gig", "history"].includes(activeTab)) {
         setActiveTab("profile");
      }
    } catch (err) {
      showToast(err.response?.data?.message || "❌ Error switching role");
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const getInitial = () => userName ? userName[0].toUpperCase() : "U";

  const statusCls = {
    verified: "fv-status fv-status-verified",
    pending:  "fv-status fv-status-pending",
    rejected: "fv-status fv-status-rejected",
  };

  const reputation = getReputationInsights({
    user: userProfile || {},
    works,
    reviews,
    hasGig: hasActiveGig,
  });
  const completedOrders = orders.filter((order) =>
    ["completed", "paid", "delivered", "success"].includes(String(order.status).toLowerCase())
  );
  const profileSkills = uniqueSkills(userProfile?.skills, userProfile?.specializations, activeGig?.skills, activeGig?.category);

  return (
    <div style={{ minHeight: "100vh", background: "#f5f5f5" }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: "80px", right: "24px", zIndex: 999,
          background: "#fff", border: "1px solid #dadbdd",
          borderRadius: "8px", padding: "12px 20px", boxShadow: "0 4px 20px rgba(0,0,0,0.12)",
          fontSize: "14px", fontWeight: 500, color: "#222325",
          animation: "fadeUp 0.3s ease",
        }}>
          {toast}
        </div>
      )}

      {/* Real-time Message Notification Toast */}
      {msgNotif && (
        <div style={{
          position: "fixed", top: "140px", right: "24px", zIndex: 999,
          background: "#1DBF73", color: "#fff",
          borderRadius: "8px", padding: "12px 20px", boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          fontSize: "14px", fontWeight: 600, display: "flex", alignItems: "center", gap: "10px",
          animation: "fadeUp 0.3s ease", cursor: "pointer"
        }} onClick={() => {
           navigate(`/chat/${msgNotif.senderId}`);
           setMsgNotif(null);
        }}>
          💬 New message received! Click to open
        </div>
      )}

      {/* ── NAVBAR ── */}
      <nav className="fv-nav">
        <span className="fv-logo" style={{ cursor: "pointer" }} onClick={() => navigate("/")}>
          Freelance<span>POW</span>
        </span>
        <div style={{ flex: 1 }} />

        <button className="fv-btn fv-btn-ghost" onClick={() => navigate("/users")}>
          Explore
        </button>
        <div
          style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}
          onClick={() => setActiveTab("profile")}
        >
          {profilePicUrl ? (
            <img
              src={`http://localhost:3001${profilePicUrl}`}
              alt="profile"
              style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", border: "2px solid #1DBF73" }}
            />
          ) : (
            <div style={{
              width: 34, height: 34, borderRadius: "50%",
              background: "linear-gradient(135deg, #1DBF73, #13544E)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "14px", fontWeight: 700, color: "#fff", border: "2px solid #1DBF73",
            }}>
              {getInitial()}
            </div>
          )}
          <span style={{ fontSize: "14px", fontWeight: 600, color: "#222325" }}>
            {userName || "My Account"}
          </span>
        </div>
        <button className="fv-btn fv-btn-ghost" onClick={logout} style={{ color: "#c62828", borderColor: "#f5c6c6" }}>
          Logout
        </button>
      </nav>

      {/* ── LAYOUT ── */}
      <div className="fv-dash-layout">
        {/* Sidebar */}
        <aside className="fv-sidebar">
          <div style={{ padding: "16px 24px 8px", fontSize: "11px", fontWeight: 700, color: "#74767e", textTransform: "uppercase", letterSpacing: "0.8px" }}>
            Dashboard
          </div>
          {sidebarItems.map((item) => (
            <div
              key={item.key}
              className={`fv-sidebar-item ${activeTab === item.key ? "active" : ""}`}
              onClick={() => setActiveTab(item.key)}
            >
              <span style={{ fontSize: "18px" }}>{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}

          <div style={{ borderTop: "1px solid #dadbdd", margin: "16px 0 8px", padding: "8px 24px 0", fontSize: "11px", fontWeight: 700, color: "#74767e", textTransform: "uppercase", letterSpacing: "0.8px" }}>
            Discover
          </div>
          <div className="fv-sidebar-item" onClick={() => navigate("/users")}>
            <span style={{ fontSize: "18px" }}>🔍</span>
            <span>Browse Freelancers</span>
          </div>
          <div className="fv-sidebar-item" onClick={() => navigate("/")}>
            <span style={{ fontSize: "18px" }}>🏠</span>
            <span>Home</span>
          </div>
        </aside>

        {/* Main */}
        <main className="fv-main-content">

          {/* PROFILE PICTURE */}
          {activeTab === "profile" && (
            <div className="fade-up">
              <h2 style={{ fontSize: "22px", fontWeight: 700, color: "#222325", marginBottom: "20px" }}>
                Profile Picture
              </h2>
              <div className="fv-panel">
                <h3 className="fv-panel-title">Update your photo</h3>
                <div style={{ display: "flex", alignItems: "center", gap: "24px", marginBottom: "20px" }}>
                  {profilePicUrl ? (
                    <img
                      src={`http://localhost:3001${profilePicUrl}`}
                      alt="Profile"
                      style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover", border: "3px solid #1DBF73" }}
                    />
                  ) : (
                    <div style={{
                      width: 80, height: 80, borderRadius: "50%",
                      background: "linear-gradient(135deg, #1DBF73, #13544E)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "28px", fontWeight: 700, color: "#fff",
                    }}>
                      {getInitial()}
                    </div>
                  )}
                  <div>
                    <p style={{ fontWeight: 600, fontSize: "15px", color: "#222325" }}>{userName}</p>
                    <p style={{ fontSize: "13px", color: "#74767e", marginTop: "4px" }}>JPG or PNG, max 5MB</p>
                  </div>
                </div>

                <label
                  style={{
                    display: "inline-block",
                    padding: "9px 18px",
                    border: "1.5px dashed #dadbdd",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontSize: "13px",
                    color: "#404145",
                    background: "#fafafa",
                    marginBottom: "16px",
                    transition: "border-color 0.2s",
                  }}
                >
                  📁 {profilePic ? profilePic.name : "Choose photo..."}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => setProfilePic(e.target.files[0])}
                  />
                </label>

                <br />
                <button className="fv-btn fv-btn-green" onClick={uploadProfilePic}>
                  Upload Photo
                </button>
              </div>

              <div className="fv-panel" style={{ marginTop: "20px" }}>
                <h3 className="fv-panel-title">Account Mode</h3>
                <p style={{ fontSize: "14px", color: "#74767e", marginBottom: "16px" }}>
                  You are currently in <strong>{userRole === "freelancer" ? "Freelancer" : "Client"}</strong> mode. You can switch modes at any time to hire talent or sell services.
                </p>
                <button className="fv-btn fv-btn-ghost" onClick={switchRole} style={{ border: "2px solid #1DBF73", color: "#1DBF73", fontWeight: 600 }}>
                  Switch to {userRole === "freelancer" ? "Client" : "Freelancer"} Mode
                </button>
              </div>

              <div className="fv-panel" style={{ marginTop: "20px" }}>
                <h3 className="fv-panel-title">Profile Depth</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "12px", marginBottom: "18px" }}>
                  {[
                    { label: "Portfolio items", value: works.filter((work) => work.status === "verified").length },
                    { label: "Completed orders", value: completedOrders.length },
                    { label: "Reviews", value: reviews.length },
                    { label: "Skills", value: profileSkills.length },
                  ].map((item) => (
                    <div key={item.label} style={{ border: "1px solid #e9ecef", borderRadius: "10px", padding: "14px", background: "#fff" }}>
                      <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#74767e" }}>{item.label}</p>
                      <div style={{ fontSize: "22px", fontWeight: 800, color: "#222325" }}>{item.value}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: "grid", gap: "12px" }}>
                  <div style={{ border: "1px solid #e9ecef", borderRadius: "10px", padding: "14px", background: "#fff" }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#222325", marginBottom: "10px" }}>Skills</div>
                    {profileSkills.length ? (
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {profileSkills.map((skill) => (
                          <span key={skill} className="fv-badge fv-badge-blue">{skill}</span>
                        ))}
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontSize: "13px", color: "#74767e" }}>Add skills to your gig to make your profile stronger.</p>
                    )}
                  </div>
                  {activeGig && (
                    <div style={{ border: "1px solid #e9ecef", borderRadius: "10px", padding: "14px", background: "#fff" }}>
                      <div style={{ fontSize: "13px", fontWeight: 700, color: "#222325", marginBottom: "8px" }}>Active gig packages</div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "10px" }}>
                        {activeGig.packages.map((pkg) => (
                          <div key={pkg.name} style={{ background: "#f9fafb", borderRadius: "8px", padding: "10px 12px" }}>
                            <div style={{ fontSize: "12px", color: "#74767e" }}>{pkg.name}</div>
                            <div style={{ fontSize: "18px", fontWeight: 700, color: "#222325" }}>₹{pkg.price}</div>
                            <div style={{ fontSize: "11px", color: "#8a8f98" }}>{pkg.deliveryDays} day delivery</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="fv-panel" style={{ marginTop: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "flex-start", marginBottom: "18px", flexWrap: "wrap" }}>
                  <div>
                    <h3 className="fv-panel-title" style={{ marginBottom: "6px" }}>Reputation Hub</h3>
                    <p style={{ fontSize: "14px", color: "#74767e", margin: 0 }}>
                      Your score grows faster when your profile, proof, and client feedback all improve together.
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "28px", fontWeight: 800, color: "#222325" }}>{reputation.score}</div>
                    <span className={`fv-badge fv-badge-${reputation.tier.tone}`}>{reputation.tier.label}</span>
                  </div>
                </div>

                <div style={{ marginBottom: "20px" }}>
                  <div style={{ height: "10px", background: "#eef0f2", borderRadius: "999px", overflow: "hidden" }}>
                    <div style={{ width: `${reputation.progress}%`, height: "100%", background: "linear-gradient(90deg, #1DBF73, #19a463)" }} />
                  </div>
                  <p style={{ fontSize: "12px", color: "#74767e", margin: "8px 0 0" }}>
                    {reputation.nextMilestone
                      ? `${Math.max(reputation.nextMilestone - reputation.score, 0)} more points to reach ${reputation.nextMilestone}`
                      : "You are at the highest visible milestone."}
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "20px" }}>
                  {reputation.trustSignals.map((item) => (
                    <div key={item.label} style={{ border: "1px solid #e9ecef", borderRadius: "10px", padding: "14px", background: "#fcfcfc" }}>
                      <p style={{ fontSize: "12px", color: "#74767e", margin: "0 0 6px" }}>{item.label}</p>
                      <div style={{ fontSize: "20px", fontWeight: 700, color: "#222325", marginBottom: "6px" }}>{item.value}</div>
                      <p style={{ fontSize: "12px", color: "#8a8f98", margin: 0, lineHeight: 1.5 }}>{item.hint}</p>
                    </div>
                  ))}
                </div>

                <div style={{ marginBottom: "20px" }}>
                  <h4 style={{ fontSize: "14px", fontWeight: 700, color: "#222325", margin: "0 0 12px" }}>How your score is calculated</h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
                    {reputation.breakdown.map((item) => (
                      <div key={item.label} style={{ border: "1px solid #e9ecef", borderRadius: "10px", padding: "14px", background: "#fff" }}>
                        <p style={{ fontSize: "12px", color: "#74767e", margin: "0 0 6px" }}>{item.label}</p>
                        <div style={{ fontSize: "20px", fontWeight: 700, color: "#222325", marginBottom: "6px" }}>
                          {item.score}/{item.max}
                        </div>
                        <p style={{ fontSize: "12px", color: "#8a8f98", margin: 0, lineHeight: 1.5 }}>{item.hint}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: "14px", fontWeight: 700, color: "#222325", margin: "0 0 12px" }}>Best ways to improve right now</h4>
                  <div style={{ display: "grid", gap: "10px" }}>
                    {reputation.opportunities.map((item) => (
                      <div key={item.title} style={{ border: "1px solid #dadbdd", borderRadius: "10px", padding: "14px 16px", background: "#fff" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", marginBottom: "6px", flexWrap: "wrap" }}>
                          <strong style={{ fontSize: "14px", color: "#222325" }}>{item.title}</strong>
                          <span className="fv-badge fv-badge-blue">{item.impact}</span>
                        </div>
                        <p style={{ fontSize: "13px", color: "#74767e", margin: 0, lineHeight: 1.5 }}>{item.description}</p>
                      </div>
                    ))}
                    {reputation.opportunities.length === 0 && (
                      <div style={{ border: "1px solid #dff3e8", borderRadius: "10px", padding: "14px 16px", background: "#f5fcf8", color: "#1a7f49", fontSize: "13px", lineHeight: 1.5 }}>
                        Your reputation profile looks strong. Keep collecting verified work and high-quality reviews to defend your current tier.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUBMIT WORK */}
          {activeTab === "work" && (
            <div className="fade-up">
              <h2 style={{ fontSize: "22px", fontWeight: 700, color: "#222325", marginBottom: "20px" }}>
                Submit Work
              </h2>
              <div className="fv-panel">
                <h3 className="fv-panel-title">Add a new work entry</h3>
                <div className="fv-form-group">
                  <label className="fv-label">Work Description</label>
                  <textarea
                    className="fv-input"
                    placeholder="Describe what you built, designed, or created..."
                    style={{ minHeight: "100px", resize: "vertical" }}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                </div>
                <div className="fv-form-group">
                  <label className="fv-label">Proof Link <span style={{ color: "#aaa", fontWeight: 400 }}>(GitHub / YouTube / Portfolio)</span></label>
                  <input
                    type="url"
                    className="fv-input"
                    placeholder="https://github.com/..."
                    value={proofLink}
                    onChange={(e) => setProofLink(e.target.value)}
                  />
                </div>
                <button className="fv-btn fv-btn-green" onClick={submitWork}>
                  Submit Work
                </button>
              </div>
            </div>
          )}

          {/* CREATE GIG */}
          {activeTab === "gig" && (
            <div className="fade-up">
              <h2 style={{ fontSize: "22px", fontWeight: 700, color: "#222325", marginBottom: "20px" }}>
                Create a Gig
              </h2>
              <div className="fv-panel">
                <h3 className="fv-panel-title">Gig details</h3>
                <div className="fv-form-group">
                  <label className="fv-label">Gig Title</label>
                  <input
                    className="fv-input"
                    placeholder='e.g. "I will design a professional logo"'
                    value={gig.title}
                    onChange={(e) => setGig({ ...gig, title: e.target.value })}
                  />
                </div>
                <div className="fv-form-group">
                  <label className="fv-label">Description</label>
                  <textarea
                    className="fv-input"
                    placeholder="Describe what you'll deliver, turnaround time, etc."
                    style={{ minHeight: "90px", resize: "vertical" }}
                    value={gig.description}
                    onChange={(e) => setGig({ ...gig, description: e.target.value })}
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  <div className="fv-form-group">
                    <label className="fv-label">Thumbnail URL</label>
                    <input
                      className="fv-input"
                      placeholder="https://example.com/cover.jpg"
                      value={gig.thumbnail}
                      onChange={(e) => setGig({ ...gig, thumbnail: e.target.value })}
                    />
                  </div>
                  <div className="fv-form-group">
                    <label className="fv-label">Skills</label>
                    <input
                      className="fv-input"
                      placeholder="React, Node.js, Figma"
                      value={gig.skills}
                      onChange={(e) => setGig({ ...gig, skills: e.target.value })}
                    />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  <div className="fv-form-group">
                    <label className="fv-label">Starting Price (₹)</label>
                    <input
                      type="number"
                      className="fv-input"
                      placeholder="e.g. 500"
                      value={gig.price}
                      onChange={(e) => setGig({ ...gig, price: e.target.value })}
                    />
                  </div>
                  <div className="fv-form-group">
                    <label className="fv-label">Category</label>
                    <select
                      className="fv-input"
                      value={gig.category}
                      onChange={(e) => setGig({ ...gig, category: e.target.value })}
                    >
                      <option value="">Select category</option>
                      <option value="design">Design</option>
                      <option value="developer">Development</option>
                      <option value="writer">Writing</option>
                      <option value="video">Video</option>
                      <option value="marketing">Marketing</option>
                    </select>
                  </div>
                </div>
                <div style={{ marginTop: "8px" }}>
                  <h4 style={{ fontSize: "15px", fontWeight: 700, color: "#222325", margin: "0 0 12px" }}>Packages</h4>
                  <div style={{ display: "grid", gap: "12px" }}>
                    {gig.packages.map((pkg, index) => (
                      <div key={pkg.name} style={{ border: "1px solid #e9ecef", borderRadius: "10px", padding: "14px", background: "#fff" }}>
                        <div style={{ fontSize: "14px", fontWeight: 700, color: "#222325", marginBottom: "12px" }}>{pkg.name}</div>
                        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                          <input
                            className="fv-input"
                            placeholder="Package description"
                            value={pkg.description}
                            onChange={(e) => {
                              const nextPackages = [...gig.packages];
                              nextPackages[index] = { ...pkg, description: e.target.value };
                              setGig({ ...gig, packages: nextPackages });
                            }}
                          />
                          <input
                            type="number"
                            className="fv-input"
                            placeholder="Price"
                            value={pkg.price}
                            onChange={(e) => {
                              const nextPackages = [...gig.packages];
                              nextPackages[index] = { ...pkg, price: e.target.value };
                              setGig({ ...gig, packages: nextPackages });
                            }}
                          />
                          <input
                            type="number"
                            className="fv-input"
                            placeholder="Days"
                            value={pkg.deliveryDays}
                            onChange={(e) => {
                              const nextPackages = [...gig.packages];
                              nextPackages[index] = { ...pkg, deliveryDays: e.target.value };
                              setGig({ ...gig, packages: nextPackages });
                            }}
                          />
                          <input
                            className="fv-input"
                            placeholder="Revisions"
                            value={pkg.revisions}
                            onChange={(e) => {
                              const nextPackages = [...gig.packages];
                              nextPackages[index] = { ...pkg, revisions: e.target.value };
                              setGig({ ...gig, packages: nextPackages });
                            }}
                          />
                        </div>
                        <input
                          className="fv-input"
                          placeholder="Features separated by commas"
                          value={pkg.features}
                          onChange={(e) => {
                            const nextPackages = [...gig.packages];
                            nextPackages[index] = { ...pkg, features: e.target.value };
                            setGig({ ...gig, packages: nextPackages });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <button className="fv-btn fv-btn-green" onClick={createGig}>
                  Publish Gig
                </button>
              </div>
            </div>
          )}

          {/* WORK HISTORY */}
          {activeTab === "history" && (
            <div className="fade-up">
              <h2 style={{ fontSize: "22px", fontWeight: 700, color: "#222325", marginBottom: "20px" }}>
                My Work History
              </h2>
              {works.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px", background: "#fff", borderRadius: "8px", border: "1px solid #dadbdd" }}>
                  <div style={{ fontSize: "48px", marginBottom: "16px" }}>📋</div>
                  <h3 style={{ fontWeight: 600, color: "#222325" }}>No work submitted yet</h3>
                  <p style={{ color: "#74767e", marginTop: "8px" }}>Submit your first work entry to start building your reputation.</p>
                  <button className="fv-btn fv-btn-green" style={{ marginTop: "20px" }} onClick={() => setActiveTab("work")}>
                    Submit Work Now
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {works.map((work) => (
                    <div key={work._id} className="fv-panel fade-up" style={{ marginBottom: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                        <p style={{ fontWeight: 600, fontSize: "14px", color: "#222325", margin: 0, flex: 1 }}>{work.content}</p>
                        <span className={statusCls[work.status] || "fv-status fv-status-pending"}>
                          {work.status}
                        </span>
                      </div>

                      <p style={{ fontSize: "12px", color: "#74767e", margin: "0 0 8px" }}>
                        🔗 Hash: <code style={{ background: "#f5f5f5", padding: "2px 6px", borderRadius: "4px", fontSize: "11px" }}>{work.hash?.substring(0, 32)}...</code>
                        <button
                          onClick={() => { navigator.clipboard.writeText(work.hash); showToast("✅ Hash copied!"); }}
                          style={{ marginLeft: "8px", background: "none", border: "none", color: "#1DBF73", cursor: "pointer", fontSize: "12px", fontWeight: 600 }}
                        >
                          Copy
                        </button>
                      </p>

                      {work.proofLink && (
                        <a href={work.proofLink} target="_blank" rel="noreferrer"
                          style={{ fontSize: "12px", color: "#1DBF73", fontWeight: 500, textDecoration: "none" }}>
                          🔗 View Proof
                        </a>
                      )}

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "8px", marginTop: "12px" }}>
                        <div style={{ background: "#f9fafb", borderRadius: "8px", padding: "10px 12px" }}>
                          <div style={{ fontSize: "11px", color: "#8a8f98", marginBottom: "4px" }}>Similarity</div>
                          <div style={{ fontSize: "14px", fontWeight: 700, color: "#222325" }}>
                            {typeof work.similarityScore === "number" ? `${Math.round(work.similarityScore * 100)}%` : "N/A"}
                          </div>
                        </div>
                        <div style={{ background: "#f9fafb", borderRadius: "8px", padding: "10px 12px" }}>
                          <div style={{ fontSize: "11px", color: "#8a8f98", marginBottom: "4px" }}>Gig Match</div>
                          <div style={{ fontSize: "14px", fontWeight: 700, color: "#222325" }}>
                            {typeof work.gigMatchScore === "number" ? `${Math.round(work.gigMatchScore * 100)}%` : "N/A"}
                          </div>
                        </div>
                        <div style={{ background: "#f9fafb", borderRadius: "8px", padding: "10px 12px" }}>
                          <div style={{ fontSize: "11px", color: "#8a8f98", marginBottom: "4px" }}>Proof Strength</div>
                          <div style={{ fontSize: "14px", fontWeight: 700, color: "#222325" }}>
                            {typeof work.proofScore === "number" ? `${Math.round(work.proofScore * 100)}%` : "N/A"}
                          </div>
                        </div>
                        <div style={{ background: "#f9fafb", borderRadius: "8px", padding: "10px 12px" }}>
                          <div style={{ fontSize: "11px", color: "#8a8f98", marginBottom: "4px" }}>AI Risk</div>
                          <div style={{ fontSize: "14px", fontWeight: 700, color: "#222325", textTransform: "capitalize" }}>
                            {work.finalRisk || "N/A"}
                          </div>
                        </div>
                      </div>

                      {work.decisionReason && (
                        <div style={{ marginTop: "10px", background: "#f6fbf8", border: "1px solid #d7f0e4", borderRadius: "8px", padding: "10px 12px" }}>
                          <div style={{ fontSize: "11px", color: "#1d6b54", fontWeight: 700, marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                            AI Validation Summary
                          </div>
                          <div style={{ fontSize: "12px", color: "#404145", lineHeight: 1.5 }}>
                            {work.decisionReason}
                          </div>
                        </div>
                      )}

                      <p style={{ fontSize: "11px", color: "#aaa", marginTop: "8px" }}>
                        {new Date(work.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "orders" && (
            <div className="fade-up">
              <h2 style={{ fontSize: "22px", fontWeight: 700, color: "#222325", marginBottom: "20px" }}>
                Order History
              </h2>
              {orders.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px", background: "#fff", borderRadius: "8px", border: "1px solid #dadbdd" }}>
                  <div style={{ fontSize: "48px", marginBottom: "16px" }}>🧾</div>
                  <h3 style={{ fontWeight: 600, color: "#222325" }}>No orders yet</h3>
                  <p style={{ color: "#74767e", marginTop: "8px" }}>Completed and active orders will appear here once the backend returns them.</p>
                </div>
              ) : (
                <div style={{ display: "grid", gap: "14px" }}>
                  {orders.map((order) => (
                    <div key={order.id} className="fv-panel" style={{ marginBottom: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", flexWrap: "wrap", marginBottom: "10px" }}>
                        <div>
                          <div style={{ fontWeight: 700, color: "#222325", marginBottom: "4px" }}>{order.gigTitle}</div>
                          <div style={{ fontSize: "13px", color: "#74767e" }}>
                            {order.isSeller ? "Client" : "Freelancer"}: {order.counterpartyName}
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: "20px", fontWeight: 800, color: "#111827" }}>₹{order.amount}</div>
                          <span className="fv-badge fv-badge-blue">{order.status}</span>
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "10px" }}>
                        <div style={{ background: "#f9fafb", borderRadius: "8px", padding: "10px 12px" }}>
                          <div style={{ fontSize: "11px", color: "#8a8f98", marginBottom: "4px" }}>Package</div>
                          <div style={{ fontSize: "14px", fontWeight: 700, color: "#222325" }}>{order.packageName}</div>
                        </div>
                        <div style={{ background: "#f9fafb", borderRadius: "8px", padding: "10px 12px" }}>
                          <div style={{ fontSize: "11px", color: "#8a8f98", marginBottom: "4px" }}>Side</div>
                          <div style={{ fontSize: "14px", fontWeight: 700, color: "#222325" }}>{order.isSeller ? "Selling" : "Buying"}</div>
                        </div>
                        <div style={{ background: "#f9fafb", borderRadius: "8px", padding: "10px 12px" }}>
                          <div style={{ fontSize: "11px", color: "#8a8f98", marginBottom: "4px" }}>Date</div>
                          <div style={{ fontSize: "14px", fontWeight: 700, color: "#222325" }}>
                            {new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                          </div>
                        </div>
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

export default Dashboard;
