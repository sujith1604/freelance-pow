import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";
import { getGigVisual, normalizeGig } from "../utils/marketplace";

const CATEGORIES = [
  { icon: "💻", label: "Web Dev",    type: "developer" },
  { icon: "🎨", label: "Design",     type: "designer"  },
  { icon: "✍️", label: "Writing",    type: "writer"    },
  { icon: "🎬", label: "Video",      type: "video"     },
  { icon: "📱", label: "Mobile",     type: "mobile"    },
  { icon: "🤖", label: "AI & ML",   type: "ai"        },
  { icon: "📊", label: "Marketing",  type: "marketing" },
  { icon: "🎵", label: "Music",      type: "music"     },
];

const GIG_ICONS = ["💻", "🎨", "✍️", "🎬", "📱", "🤖", "📊", "🎵"];

function Home() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [gigs, setGigs] = useState([]);
  const isLoggedIn = !!localStorage.getItem("token");
  const currentUserId = localStorage.getItem("userId");

  useEffect(() => {
    API.get("/gigs")
      .then((res) => setGigs((Array.isArray(res.data) ? res.data : []).map((gig) => normalizeGig(gig))))
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!search.trim()) return;
    navigate(`/users?search=${encodeURIComponent(search)}`);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f5f5f5", fontFamily: "Inter, sans-serif" }}>

      {/* ── NAVBAR ── */}
      <nav className="fv-nav">
        <span className="fv-logo" style={{ cursor: "pointer" }} onClick={() => navigate("/")}>
          Freelance<span>POW</span>
        </span>

        <div style={{ flex: 1 }} />

        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <button
            className="fv-btn fv-btn-ghost"
            onClick={() => navigate("/users")}
          >
            Explore
          </button>
          {isLoggedIn ? (
            <button className="fv-btn fv-btn-green" onClick={() => navigate("/dashboard")}>
              Dashboard
            </button>
          ) : (
            <>
              <button className="fv-btn fv-btn-ghost" onClick={() => navigate("/login")}>
                Sign In
              </button>
              <button className="fv-btn fv-btn-green" onClick={() => navigate("/register")}>
                Join Now
              </button>
            </>
          )}
        </div>
      </nav>

      {/* ── HERO ── */}
      <div className="fv-hero">
        <h1>Find the perfect <em style={{ fontStyle: "normal", color: "#97f0c6" }}>freelance</em><br />services for your business</h1>
        <p>Work with talented people at the most affordable price</p>

        <form className="fv-search-bar" onSubmit={handleSearch}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder='Try "build a website" or "design a logo"'
          />
          <button type="submit">Search</button>
        </form>

        <div style={{ marginTop: "24px", display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap", position: "relative" }}>
          {["Logo Design", "WordPress", "UI/UX Design", "React Dev"].map((tag) => (
            <span
              key={tag}
              onClick={() => navigate(`/users?search=${encodeURIComponent(tag)}`)}
              style={{
                background: "rgba(255,255,255,0.15)",
                border: "1px solid rgba(255,255,255,0.3)",
                borderRadius: "20px",
                padding: "5px 14px",
                fontSize: "13px",
                cursor: "pointer",
                color: "#fff",
                transition: "background 0.2s",
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* ── CATEGORIES ── */}
      <div className="fv-section">
        <h2 className="fv-section-title">Browse by Category</h2>
        <p className="fv-section-sub">Explore the most popular freelance services</p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "14px" }}>
          {CATEGORIES.map((cat) => (
            <div
              key={cat.type}
              className="fv-cat-chip"
              onClick={() => navigate(`/users?type=${cat.type}`)}
            >
              <span className="fv-cat-icon">{cat.icon}</span>
              <span className="fv-cat-label">{cat.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── GIGS ── */}
      {gigs.length > 0 && (
        <div className="fv-section" style={{ paddingTop: 0 }}>
          <h2 className="fv-section-title">🔥 Popular Services</h2>
          <p className="fv-section-sub">Top-rated gigs from our freelancers</p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "20px" }}>
            {gigs.map((gig, i) => {
              const visual = getGigVisual(gig, i);
              return (
                <div
                  key={gig._id}
                  className="fv-gig-card fade-up"
                  onClick={() => navigate(`/gig/${gig._id}`)}
                >
                  {visual.type === "image" ? (
                    <img src={visual.src} alt={gig.title} className="fv-gig-img" style={{ objectFit: "cover" }} />
                  ) : (
                    <div
                      className="fv-gig-img"
                      style={{ background: visual.background }}
                    >
                      {visual.label || GIG_ICONS[i % GIG_ICONS.length]}
                    </div>
                  )}

                  <div className="fv-gig-body">
                    {gig.userId && (
                      <div className="fv-seller-row">
                        <div
                          style={{
                            width: 28, height: 28, borderRadius: "50%",
                            background: "linear-gradient(135deg, #1DBF73, #13544E)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0,
                          }}
                        >
                          {gig.userId.name?.[0]?.toUpperCase()}
                        </div>
                        <span className="fv-seller-name">{gig.userId.name}</span>
                      </div>
                    )}
                    <p className="fv-gig-title">{gig.title}</p>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "10px" }}>
                      {gig.packages.slice(0, 3).map((pkg) => (
                        <span key={pkg.name} className="fv-badge fv-badge-blue">
                          {pkg.name} ₹{pkg.price}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="fv-gig-footer">
                    <span className="fv-gig-price">
                      Starting at <strong>₹{gig.price}</strong>
                    </span>
                    {(gig.userId?._id || gig.userId) === currentUserId ? (
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "#74767e" }}>Your Gig</span>
                    ) : (
                      <button
                        className="fv-btn fv-btn-green"
                        style={{ padding: "6px 14px", fontSize: "12px" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          const freelancerId = gig.userId?._id || gig.userId;
                          if (!freelancerId) return;
                          navigate(`/order/${freelancerId}?gigId=${gig._id}&package=${gig.packages[0]?.name || "Basic"}`);
                        }}
                      >
                        Order
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── TRUST BANNER ── */}
      <div style={{ background: "#f0fdf6", borderTop: "1px solid #d1fae5", padding: "40px 32px", textAlign: "center" }}>
        <p style={{ color: "#404145", fontSize: "15px", fontWeight: 500, margin: 0 }}>
          Trusted by <strong style={{ color: "#1DBF73" }}>10,000+</strong> businesses • Proof-of-Work verified freelancers • Secure payments
        </p>
      </div>

      {/* ── FOOTER ── */}
      <footer style={{ background: "#222325", color: "#fff", padding: "40px 32px 24px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "24px" }}>
          <div>
            <div className="fv-logo" style={{ marginBottom: "10px" }}>
              Freelance<span>POW</span>
            </div>
            <p style={{ color: "#aaa", fontSize: "13px", maxWidth: "260px", lineHeight: 1.6 }}>
              The marketplace for blockchain-verified freelance services.
            </p>
          </div>
          {[
            { title: "For Freelancers", links: ["Register", "Dashboard", "My Gigs"] },
            { title: "For Clients", links: ["Explore", "Post Project", "Reviews"] },
            { title: "Company", links: ["About", "Contact", "Blog"] },
          ].map((col) => (
            <div key={col.title}>
              <p style={{ fontWeight: 700, marginBottom: "10px", fontSize: "14px" }}>{col.title}</p>
              {col.links.map((l) => (
                <p key={l} style={{ color: "#aaa", fontSize: "13px", marginBottom: "6px", cursor: "pointer" }}>
                  {l}
                </p>
              ))}
            </div>
          ))}
        </div>
        <div style={{ maxWidth: 1280, margin: "28px auto 0", borderTop: "1px solid #333", paddingTop: "20px", color: "#666", fontSize: "12px" }}>
          © 2025 FreelancePOW. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default Home;
