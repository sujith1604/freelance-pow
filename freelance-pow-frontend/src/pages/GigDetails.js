import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import API from "../api";
import { getGigVisual, normalizeGig } from "../utils/marketplace";

function GigDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUserId = localStorage.getItem("userId");
  const [gig, setGig] = useState(null);
  const [selectedPackage, setSelectedPackage] = useState("Basic");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    API.get(`/gigs/${id}`)
      .then((res) => {
        const normalized = normalizeGig(res.data);
        setGig(normalized);
        setSelectedPackage(normalized.packages[0]?.name || "Basic");
      })
      .catch((err) => {
        console.error("Error loading gig:", err);
        setGig(null);
        setError(err.response?.data?.message || "Unable to load this gig right now.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const selectedTier = useMemo(
    () => gig?.packages.find((pkg) => pkg.name === selectedPackage) || gig?.packages[0],
    [gig, selectedPackage]
  );

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#74767e", fontFamily: "Inter, sans-serif" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "36px", marginBottom: "12px" }}>⏳</div>
          Loading gig...
        </div>
      </div>
    );
  }

  if (error || !gig) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#74767e", fontFamily: "Inter, sans-serif", padding: "24px" }}>
        <div style={{ textAlign: "center", maxWidth: "420px", background: "#fff", border: "1px solid #dadbdd", borderRadius: "12px", padding: "32px" }}>
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>⚠️</div>
          <h2 style={{ margin: "0 0 8px", color: "#222325", fontSize: "22px" }}>Gig unavailable</h2>
          <p style={{ margin: "0 0 20px", lineHeight: 1.6 }}>{error || "This gig could not be found."}</p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <button className="fv-btn fv-btn-green" onClick={() => navigate("/users")}>Browse Freelancers</button>
            <button className="fv-btn fv-btn-ghost" onClick={() => navigate(-1)}>Go Back</button>
          </div>
        </div>
      </div>
    );
  }

  const sellerId = gig.userId?._id || gig.userId;
  const isOwnGig = String(sellerId) === String(currentUserId);
  const visual = getGigVisual(gig);

  return (
    <div style={{ minHeight: "100vh", background: "#f5f5f5", fontFamily: "Inter, sans-serif" }}>
      <nav className="fv-nav">
        <span className="fv-logo" style={{ cursor: "pointer" }} onClick={() => navigate("/")}>
          Freelance<span>POW</span>
        </span>
        <div style={{ flex: 1 }} />
        <button className="fv-btn fv-btn-ghost" onClick={() => navigate(-1)}>← Back</button>
      </nav>

      <div style={{ maxWidth: 1180, margin: "0 auto", padding: "40px 24px", display: "grid", gridTemplateColumns: "minmax(0, 1fr) 360px", gap: "28px" }}>
        <div>
          <div style={{ fontSize: "13px", color: "#74767e", marginBottom: "10px" }}>
            {gig.category ? `${gig.category} service` : "Gig details"}
          </div>
          <h1 style={{ fontSize: "28px", fontWeight: 700, color: "#222325", margin: "0 0 16px", lineHeight: 1.3 }}>
            {gig.title}
          </h1>

          {gig.userId && (
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
              <div style={{
                width: 44, height: 44, borderRadius: "50%",
                background: "linear-gradient(135deg, #1DBF73, #13544E)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "16px", fontWeight: 700, color: "#fff",
              }}>
                {gig.userId.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: "15px", color: "#222325" }}>{gig.userId.name}</div>
                <div style={{ fontSize: "12px", color: "#74767e" }}>{gig.userId.jobTitle || "Seller"}</div>
              </div>
            </div>
          )}

          {visual.type === "image" ? (
            <img
              src={visual.src}
              alt={gig.title}
              style={{ width: "100%", height: "340px", borderRadius: "14px", objectFit: "cover", marginBottom: "24px", border: "1px solid #dadbdd" }}
            />
          ) : (
            <div style={{
              width: "100%", height: "340px", borderRadius: "14px",
              background: visual.background, display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "88px", marginBottom: "24px", border: "1px solid #dadbdd", color: "#1a3d33", fontWeight: 800,
            }}>
              {visual.label}
            </div>
          )}

          <div className="fv-panel" style={{ marginBottom: "20px" }}>
            <h2 style={{ fontSize: "17px", fontWeight: 700, color: "#222325", marginBottom: "12px" }}>About This Gig</h2>
            <p style={{ color: "#404145", fontSize: "14px", lineHeight: 1.7, margin: 0 }}>
              {gig.description || "No description provided."}
            </p>
          </div>

          {!!gig.skills.length && (
            <div className="fv-panel" style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "17px", fontWeight: 700, color: "#222325", marginBottom: "12px" }}>Skills & Tools</h2>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {gig.skills.map((skill) => (
                  <span key={skill} className="fv-badge fv-badge-blue">{skill}</span>
                ))}
              </div>
            </div>
          )}

          <div className="fv-panel">
            <h2 style={{ fontSize: "17px", fontWeight: 700, color: "#222325", marginBottom: "16px" }}>Packages</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
              {gig.packages.map((pkg) => {
                const active = pkg.name === selectedPackage;
                return (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => setSelectedPackage(pkg.name)}
                    style={{
                      textAlign: "left",
                      border: active ? "2px solid #1DBF73" : "1px solid #dadbdd",
                      borderRadius: "12px",
                      padding: "18px",
                      background: active ? "#f5fcf8" : "#fff",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", marginBottom: "10px" }}>
                      <strong style={{ color: "#222325", fontSize: "16px" }}>{pkg.title}</strong>
                      <span style={{ color: "#1DBF73", fontWeight: 800, fontSize: "18px" }}>₹{pkg.price}</span>
                    </div>
                    <p style={{ fontSize: "13px", color: "#74767e", lineHeight: 1.5, margin: "0 0 12px" }}>{pkg.description}</p>
                    <div style={{ display: "flex", gap: "14px", fontSize: "12px", color: "#404145", marginBottom: "12px", flexWrap: "wrap" }}>
                      <span>⏱ {pkg.deliveryDays || 1} days</span>
                      <span>🔁 {pkg.revisions} revisions</span>
                    </div>
                    <div style={{ display: "grid", gap: "6px" }}>
                      {pkg.features.slice(0, 4).map((feature) => (
                        <div key={feature} style={{ fontSize: "12px", color: "#404145" }}>✓ {feature}</div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <div style={{ position: "sticky", top: "80px" }}>
            <div style={{
              background: "#fff", border: "1px solid #dadbdd", borderRadius: "12px",
              overflow: "hidden", boxShadow: "0 2px 16px rgba(0,0,0,0.08)"
            }}>
              <div style={{ padding: "20px", borderBottom: "1px solid #dadbdd" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "10px" }}>
                  <div>
                    <div style={{ fontSize: "13px", color: "#74767e", marginBottom: "6px" }}>Selected package</div>
                    <div style={{ fontSize: "19px", fontWeight: 700, color: "#222325" }}>{selectedTier?.title}</div>
                  </div>
                  <span style={{ fontSize: "26px", fontWeight: 800, color: "#222325" }}>₹{selectedTier?.price || gig.price}</span>
                </div>
                <p style={{ fontSize: "13px", color: "#74767e", lineHeight: 1.6, margin: 0 }}>
                  {selectedTier?.description}
                </p>
              </div>

              <div style={{ padding: "20px", display: "grid", gap: "12px" }}>
                <div style={{ display: "grid", gap: "8px", background: "#f9fafb", borderRadius: "10px", padding: "14px" }}>
                  <div style={{ fontSize: "12px", color: "#404145" }}>⏱ Delivery in {selectedTier?.deliveryDays || 1} days</div>
                  <div style={{ fontSize: "12px", color: "#404145" }}>🔁 {selectedTier?.revisions} revisions included</div>
                  <div style={{ fontSize: "12px", color: "#404145" }}>⭐ Review and rating after completion</div>
                </div>

                {isOwnGig ? (
                  <div style={{ background: "#f9fafb", border: "1px solid #e9ecef", borderRadius: "8px", padding: "14px", textAlign: "center", fontSize: "13px", color: "#74767e", fontWeight: 600 }}>
                    This is your own gig. You cannot message, hire, or review yourself.
                  </div>
                ) : (
                  <>
                    <button
                      className="fv-btn fv-btn-green"
                      style={{ width: "100%", padding: "13px", fontSize: "15px" }}
                      onClick={() => {
                        const params = new URLSearchParams({
                          gigId: gig._id,
                          package: selectedTier?.name || "Basic",
                        });
                        navigate(`/order/${sellerId}?${params.toString()}`);
                      }}
                    >
                      Continue ({selectedTier?.title} - ₹{selectedTier?.price || gig.price}) →
                    </button>
                    <button
                      className="fv-btn fv-btn-outline"
                      style={{ width: "100%", padding: "11px", fontSize: "14px" }}
                      onClick={() => navigate(`/chat/${sellerId}`)}
                    >
                      💬 Contact Seller
                    </button>
                    <button
                      className="fv-btn fv-btn-ghost"
                      style={{ width: "100%", padding: "11px", fontSize: "14px" }}
                      onClick={() => navigate(`/profile/${sellerId}`)}
                    >
                      👤 View Seller Profile
                    </button>
                  </>
                )}
              </div>

              <div style={{ padding: "0 20px 20px", fontSize: "12px", color: "#74767e" }}>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "6px" }}>
                  <span>✅</span> Clear package scope before checkout
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "6px" }}>
                  <span>🧾</span> Order gets linked to buyer and seller history
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span>🔒</span> Secure payment via Razorpay
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GigDetails;
