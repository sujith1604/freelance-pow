import React, { useState, useEffect, useCallback } from "react";
import API from "../api";
import { useParams, useNavigate } from "react-router-dom";
import { getReputationInsights } from "../utils/reputation";

function Review() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUserId = localStorage.getItem("userId");
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [reviews, setReviews] = useState([]);
  const [works, setWorks] = useState([]);
  const [freelancer, setFreelancer] = useState(null);
  const [hasGig, setHasGig] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [reviewRes, workRes, userRes, gigRes] = await Promise.all([
        API.get(`/reviews/${id}`),
        API.get(`/work/${id}`),
        API.get(`/auth/user/${id}`),
        API.get(`/gigs/${id}`).catch(() => ({ data: null })),
      ]);
      setReviews(reviewRes.data);
      setWorks(workRes.data);
      setFreelancer(userRes.data);
      setHasGig(Boolean(gigRes.data?._id));
    } catch (err) {
      console.error("Error loading review page:", err);
      setError(err.response?.data?.message || "Unable to load freelancer details right now.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const reputation = getReputationInsights({
    user: freelancer || {},
    works,
    reviews,
    hasGig,
  });

  const verifiedWorks = works.filter((work) => work.status === "verified");

  const submitReview = async () => {
    if (rating === 0) { showToast("❌ Please select a rating"); return; }
    if (!comment.trim()) { showToast("❌ Please write a comment"); return; }
    try {
      setSubmitting(true);
      await API.post("/reviews", { freelancerId: id, rating, comment });
      setRating(0);
      setComment("");
      fetchData();
      showToast("✅ Review submitted!");
    } catch (err) {
      showToast(err.response?.data?.message || "❌ Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const STAR_LABELS = ["", "Poor", "Fair", "Good", "Very Good", "Excellent"];
  const isSelfReview = currentUserId === id;

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#74767e", fontFamily: "Inter, sans-serif" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "36px", marginBottom: "12px" }}>⏳</div>
          Loading reviews...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#74767e", fontFamily: "Inter, sans-serif", padding: "24px" }}>
        <div style={{ textAlign: "center", maxWidth: "420px", background: "#fff", border: "1px solid #dadbdd", borderRadius: "12px", padding: "32px" }}>
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>⚠️</div>
          <h2 style={{ margin: "0 0 8px", color: "#222325", fontSize: "22px" }}>Unable to load reviews</h2>
          <p style={{ margin: "0 0 20px", lineHeight: 1.6 }}>{error}</p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <button className="fv-btn fv-btn-green" onClick={fetchData}>Try Again</button>
            <button className="fv-btn fv-btn-ghost" onClick={() => navigate(-1)}>Go Back</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f5f5f5", fontFamily: "Inter, sans-serif" }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: "80px", right: "24px", zIndex: 999,
          background: "#fff", border: "1px solid #dadbdd",
          borderRadius: "8px", padding: "12px 20px", boxShadow: "0 4px 20px rgba(0,0,0,0.12)",
          fontSize: "14px", fontWeight: 500, color: "#222325",
        }}>
          {toast}
        </div>
      )}

      {/* Navbar */}
      <nav className="fv-nav">
        <span className="fv-logo" style={{ cursor: "pointer" }} onClick={() => navigate("/")}>
          Freelance<span>POW</span>
        </span>
        <div style={{ flex: 1 }} />
        <button className="fv-btn fv-btn-ghost" onClick={() => navigate(-1)}>← Back</button>
      </nav>

      <div style={{ maxWidth: 720, margin: "40px auto", padding: "0 24px" }}>
        {/* Freelancer profile */}
        {freelancer && (
          <div className="fv-panel" style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "24px" }}>
            {freelancer.profilePic ? (
              <img
                src={`http://localhost:3001${freelancer.profilePic}`}
                alt={freelancer.name}
                style={{ width: 60, height: 60, borderRadius: "50%", objectFit: "cover", border: "2px solid #1DBF73" }}
              />
            ) : (
              <div style={{
                width: 60, height: 60, borderRadius: "50%",
                background: "linear-gradient(135deg, #1DBF73, #13544E)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "22px", fontWeight: 700, color: "#fff",
              }}>
                {freelancer.name?.[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <h1 style={{ fontSize: "18px", fontWeight: 700, margin: "0 0 4px", color: "#222325" }}>{freelancer.name}</h1>
              <p style={{ fontSize: "13px", color: "#74767e", margin: 0 }}>{freelancer.jobTitle || "Freelancer"}</p>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", marginTop: "8px" }}>
                <span className={`fv-badge fv-badge-${reputation.tier.tone}`}>{reputation.tier.label}</span>
                <span style={{ fontSize: "13px", color: "#404145" }}>
                  Live reputation score <strong>{reputation.score}</strong>
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="fv-panel" style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", flexWrap: "wrap", marginBottom: "16px" }}>
            <div>
              <h2 className="fv-panel-title" style={{ marginBottom: "6px" }}>Reputation Signals</h2>
              <p style={{ fontSize: "13px", color: "#74767e", margin: 0 }}>
                Buyers can compare real proof, reviews, and delivery quality before hiring.
              </p>
            </div>
            <span style={{ fontSize: "12px", color: "#74767e" }}>
              {reputation.nextMilestone
                ? `${Math.max(reputation.nextMilestone - reputation.score, 0)} points from next milestone`
                : "Highest visible milestone"}
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "12px" }}>
            {reputation.trustSignals.map((signal) => (
              <div key={signal.label} style={{ border: "1px solid #e9ecef", borderRadius: "10px", padding: "14px", background: "#fcfcfc" }}>
                <div style={{ fontSize: "12px", color: "#74767e", marginBottom: "6px" }}>{signal.label}</div>
                <div style={{ fontSize: "20px", fontWeight: 700, color: "#222325", marginBottom: "6px" }}>{signal.value}</div>
                <div style={{ fontSize: "12px", color: "#8a8f98", lineHeight: 1.5 }}>{signal.hint}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginTop: "12px" }}>
            {reputation.breakdown.map((item) => (
              <div key={item.label} style={{ border: "1px solid #e9ecef", borderRadius: "10px", padding: "14px", background: "#fff" }}>
                <div style={{ fontSize: "12px", color: "#74767e", marginBottom: "6px" }}>{item.label}</div>
                <div style={{ fontSize: "20px", fontWeight: 700, color: "#222325", marginBottom: "6px" }}>
                  {item.score}/{item.max}
                </div>
                <div style={{ fontSize: "12px", color: "#8a8f98", lineHeight: 1.5 }}>{item.hint}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Portfolio / Verified Works */}
        <div style={{ marginBottom: "32px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 700, color: "#222325", marginBottom: "16px" }}>
            Portfolio & Verified Work
          </h2>

          {verifiedWorks.length === 0 ? (
            <div style={{ textAlign: "center", padding: "30px", background: "#fff", borderRadius: "8px", border: "1px solid #dadbdd", color: "#74767e", fontSize: "14px" }}>
              No verified work available yet.
            </div>
          ) : (
            <div style={{ display: "grid", gap: "14px" }}>
              {verifiedWorks.map((work) => (
                <div key={work._id} className="fv-panel" style={{ marginBottom: 0, padding: "16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                    <p style={{ fontWeight: 600, fontSize: "15px", color: "#222325", margin: 0, flex: 1 }}>{work.content}</p>
                    <span className="fv-badge fv-badge-green" style={{ fontSize: "11px" }}>VERIFIED ON-CHAIN</span>
                  </div>
                  
                  {work.proofLink && (
                    <div style={{ background: "#f9fafb", padding: "10px", borderRadius: "6px", fontSize: "12px", color: "#404145" }}>
                      <a href={work.proofLink} target="_blank" rel="noopener noreferrer" style={{ color: "#1DBF73", textDecoration: "none", fontWeight: 500 }}>
                        🔗 View Project
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Review form */}
        {isSelfReview ? (
          <div className="fv-panel fade-up" style={{ marginBottom: "24px", textAlign: "center" }}>
            <h2 className="fv-panel-title">Reviews Disabled</h2>
            <p style={{ fontSize: "14px", color: "#74767e", margin: 0 }}>
              You cannot write a review for yourself.
            </p>
          </div>
        ) : (
          <div className="fv-panel fade-up" style={{ marginBottom: "24px" }}>
            <h2 className="fv-panel-title">Leave a Review</h2>

            <div style={{ marginBottom: "20px" }}>
              <label className="fv-label" style={{ marginBottom: "10px" }}>Your Rating</label>
              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onMouseEnter={() => setHovered(star)}
                    onMouseLeave={() => setHovered(0)}
                    onClick={() => setRating(star)}
                    style={{
                      background: "none",
                      border: "none",
                      fontSize: "32px",
                      cursor: "pointer",
                      color: star <= (hovered || rating) ? "#ffb33e" : "#dadbdd",
                      transition: "color 0.1s, transform 0.1s",
                      transform: star <= (hovered || rating) ? "scale(1.1)" : "scale(1)",
                      padding: "0 2px",
                    }}
                  >
                    ★
                  </button>
                ))}
                {(hovered || rating) > 0 && (
                  <span style={{ fontSize: "13px", color: "#74767e", marginLeft: "8px" }}>
                    {STAR_LABELS[hovered || rating]}
                  </span>
                )}
              </div>
            </div>

            <div className="fv-form-group">
              <label className="fv-label">Your Review</label>
              <textarea
                className="fv-input"
                placeholder="Share your experience working with this freelancer..."
                style={{ minHeight: "110px", resize: "vertical" }}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>

            <button
              className="fv-btn fv-btn-green"
              onClick={submitReview}
              disabled={submitting}
            >
              {submitting ? "Submitting…" : "Submit Review"}
            </button>
          </div>
        )}

        {/* Reviews list */}
        <h2 style={{ fontSize: "18px", fontWeight: 700, color: "#222325", marginBottom: "16px" }}>
          Reviews ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", background: "#fff", borderRadius: "8px", border: "1px solid #dadbdd", color: "#74767e" }}>
            No reviews yet. Be the first to review!
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {reviews.map((r) => (
              <div key={r._id} className="fv-panel fade-up" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                  {r.reviewerId?.profilePic ? (
                    <img
                      src={`http://localhost:3001${r.reviewerId.profilePic}`}
                      alt="Reviewer"
                      style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{
                      width: 40, height: 40, borderRadius: "50%",
                      background: "linear-gradient(135deg, #1DBF73, #13544E)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "15px", fontWeight: 700, color: "#fff", flexShrink: 0,
                    }}>
                      {r.reviewerId?.name?.[0]?.toUpperCase() || "?"}
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                      <span style={{ fontWeight: 600, fontSize: "14px", color: "#222325" }}>
                        {r.reviewerId?.name || "Anonymous"}
                      </span>
                      <span style={{ fontSize: "11px", color: "#aaa" }}>
                        {new Date(r.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                      </span>
                    </div>
                    <div style={{ color: "#ffb33e", fontSize: "14px", marginBottom: "6px" }}>
                      {"★".repeat(r.rating)}
                      <span style={{ color: "#dadbdd" }}>{"★".repeat(5 - r.rating)}</span>
                    </div>
                    <p style={{ color: "#404145", fontSize: "14px", margin: 0, lineHeight: 1.6 }}>
                      {r.comment}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Review;
