import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../api";
import { getReputationInsights } from "../utils/reputation";
import { extractOrders, getGigVisual, normalizeGig, normalizeOrder, uniqueSkills } from "../utils/marketplace";

const ORDER_ENDPOINTS = (userId) => [
  `/orders/user/${userId}`,
  `/orders/${userId}`,
  `/orders/profile/${userId}`,
  `/orders`,
];

function Profile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const currentUserId = localStorage.getItem("userId");

  const [user, setUser] = useState(null);
  const [works, setWorks] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [gig, setGig] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    for (const endpoint of ORDER_ENDPOINTS(userId)) {
      try {
        const res = await API.get(endpoint);
        const rawOrders = extractOrders(res.data);
        if (!rawOrders.length && endpoint !== "/orders") {
          continue;
        }
        const normalized = rawOrders
          .map((order) => normalizeOrder(order, userId))
          .filter((order) => String(order.sellerId) === String(userId) || String(order.buyerId) === String(userId));
        setOrders(normalized);
        return;
      } catch (err) {
        continue;
      }
    }
    setOrders([]);
  }, [userId]);

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const [profileRes, reviewRes, gigRes] = await Promise.all([
        API.get(`/auth/profile/${userId}`),
        API.get(`/reviews/${userId}`).catch(() => ({ data: [] })),
        API.get(`/gigs/${userId}`).catch(() => ({ data: null })),
      ]);

      setUser(profileRes.data.user);
      setWorks(profileRes.data.works || []);
      setReviews(Array.isArray(reviewRes.data) ? reviewRes.data : []);
      setGig(gigRes.data ? normalizeGig(gigRes.data) : null);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchProfile();
    fetchOrders();
  }, [fetchOrders, fetchProfile]);

  const verifiedWorks = useMemo(
    () => works.filter((work) => work.status === "verified"),
    [works]
  );

  const completedOrders = useMemo(
    () => orders.filter((order) => ["completed", "paid", "delivered", "success"].includes(String(order.status).toLowerCase())),
    [orders]
  );

  const reputation = getReputationInsights({
    user: user || {},
    works,
    reviews,
    hasGig: Boolean(gig?._id),
  });

  const skills = useMemo(
    () => uniqueSkills(
      user?.skills,
      user?.specializations,
      gig?.skills,
      gig?.category,
      verifiedWorks.flatMap((work) => work.skills || work.tags || [])
    ),
    [gig?.category, gig?.skills, user?.skills, user?.specializations, verifiedWorks]
  );

  if (loading) {
    return <p className="p-6">Loading profile...</p>;
  }

  if (!user) {
    return <p className="p-6">Profile not found.</p>;
  }

  const visual = getGigVisual(gig || {});
  const isOwnProfile = String(currentUserId) === String(userId);

  return (
    <div style={{ minHeight: "100vh", background: "#f5f5f5", fontFamily: "Inter, sans-serif", padding: "32px 20px" }}>
      <div style={{ maxWidth: "1120px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "20px", flexWrap: "wrap" }}>
          <div>
            <h1 style={{ fontSize: "28px", color: "#222325", margin: "0 0 6px" }}>{user.name}</h1>
            <p style={{ margin: 0, color: "#74767e" }}>{user.jobTitle || "Freelancer"}</p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {!isOwnProfile && (
              <>
                <button className="fv-btn fv-btn-outline" onClick={() => navigate(`/chat/${userId}`)}>Message</button>
                <button className="fv-btn fv-btn-green" onClick={() => navigate(`/review/${userId}`)}>Review</button>
              </>
            )}
            <button className="fv-btn fv-btn-ghost" onClick={() => navigate(-1)}>Back</button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "320px minmax(0, 1fr)", gap: "20px" }}>
          <div style={{ display: "grid", gap: "18px" }}>
            <div className="fv-panel" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                <img
                  src={user.profilePic ? `http://localhost:3001${user.profilePic}` : "https://via.placeholder.com/100"}
                  alt="Profile"
                  style={{ width: 104, height: 104, borderRadius: "50%", objectFit: "cover", border: "3px solid #1DBF73", marginBottom: "14px" }}
                />
                <div style={{ fontSize: "22px", fontWeight: 800, color: "#222325" }}>{reputation.score}</div>
                <span className={`fv-badge fv-badge-${reputation.tier.tone}`} style={{ marginTop: "8px" }}>{reputation.tier.label}</span>
                <p style={{ fontSize: "13px", color: "#74767e", margin: "14px 0 0", lineHeight: 1.6 }}>
                  {user.bio || "Freelancer building trust through verified work, client reviews, and consistent delivery."}
                </p>
              </div>
            </div>

            <div className="fv-panel" style={{ marginBottom: 0 }}>
              <h3 className="fv-panel-title">Profile Strength</h3>
              <div style={{ display: "grid", gap: "10px" }}>
                {[
                  { label: "Verified portfolio", value: verifiedWorks.length },
                  { label: "Completed orders", value: completedOrders.length },
                  { label: "Client reviews", value: reviews.length },
                  { label: "Active gig", value: gig ? "Yes" : "No" },
                ].map((item) => (
                  <div key={item.label} style={{ display: "flex", justifyContent: "space-between", gap: "10px", fontSize: "14px", color: "#404145" }}>
                    <span>{item.label}</span>
                    <strong style={{ color: "#222325" }}>{item.value}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="fv-panel" style={{ marginBottom: 0 }}>
              <h3 className="fv-panel-title">Skills</h3>
              {skills.length ? (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {skills.map((skill) => (
                    <span key={skill} className="fv-badge fv-badge-blue">{skill}</span>
                  ))}
                </div>
              ) : (
                <p style={{ color: "#74767e", margin: 0, fontSize: "14px" }}>No skills listed yet.</p>
              )}
            </div>
          </div>

          <div style={{ display: "grid", gap: "18px" }}>
            <div className="fv-panel" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", flexWrap: "wrap", marginBottom: "12px" }}>
                <h2 className="fv-panel-title" style={{ marginBottom: 0 }}>Reputation Overview</h2>
                <span style={{ fontSize: "12px", color: "#6b7280" }}>
                  {reputation.nextMilestone
                    ? `${Math.max(reputation.nextMilestone - reputation.score, 0)} points to next milestone`
                    : "Top milestone reached"}
                </span>
              </div>
              <div style={{ height: "10px", background: "#e5e7eb", borderRadius: "999px", overflow: "hidden", marginBottom: "14px" }}>
                <div style={{ width: `${reputation.progress}%`, height: "100%", background: "linear-gradient(90deg, #1DBF73, #13544E)" }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px" }}>
                {reputation.trustSignals.map((signal) => (
                  <div key={signal.label} style={{ padding: "12px", borderRadius: "10px", background: "#fff", border: "1px solid #e5e7eb" }}>
                    <div style={{ fontSize: "12px", color: "#6b7280", marginBottom: "4px" }}>{signal.label}</div>
                    <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>{signal.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="fv-panel" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", marginBottom: "14px", flexWrap: "wrap" }}>
                <h2 className="fv-panel-title" style={{ marginBottom: 0 }}>Active Gig</h2>
                {gig && (
                  <button className="fv-btn fv-btn-ghost" onClick={() => navigate(`/gig/${gig._id}`)}>
                    Open Gig
                  </button>
                )}
              </div>
              {gig ? (
                <div style={{ display: "grid", gridTemplateColumns: "240px minmax(0, 1fr)", gap: "16px", alignItems: "stretch" }}>
                  {visual.type === "image" ? (
                    <img src={visual.src} alt={gig.title} style={{ width: "100%", height: "170px", borderRadius: "12px", objectFit: "cover" }} />
                  ) : (
                    <div style={{ width: "100%", height: "170px", borderRadius: "12px", background: visual.background, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "58px", color: "#1a3d33", fontWeight: 800 }}>
                      {visual.label}
                    </div>
                  )}
                  <div>
                    <h3 style={{ margin: "0 0 8px", fontSize: "18px", color: "#222325" }}>{gig.title}</h3>
                    <p style={{ margin: "0 0 12px", fontSize: "14px", color: "#74767e", lineHeight: 1.6 }}>
                      {gig.description}
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "10px" }}>
                      {gig.packages.map((pkg) => (
                        <div key={pkg.name} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px" }}>
                          <div style={{ fontSize: "12px", color: "#6b7280", marginBottom: "6px" }}>{pkg.title}</div>
                          <div style={{ fontSize: "20px", fontWeight: 700, color: "#111827", marginBottom: "6px" }}>₹{pkg.price}</div>
                          <div style={{ fontSize: "12px", color: "#404145" }}>{pkg.deliveryDays || 1} day delivery</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p style={{ color: "#74767e", margin: 0 }}>No active gig published yet.</p>
              )}
            </div>

            <div className="fv-panel" style={{ marginBottom: 0 }}>
              <h2 className="fv-panel-title">Portfolio</h2>
              {verifiedWorks.length === 0 ? (
                <p style={{ color: "#74767e", margin: 0 }}>No verified portfolio items yet.</p>
              ) : (
                <div style={{ display: "grid", gap: "12px" }}>
                  {verifiedWorks.map((work) => (
                    <div key={work._id} style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "14px", background: "#fff" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "flex-start", marginBottom: "8px" }}>
                        <strong style={{ color: "#222325" }}>{work.content}</strong>
                        <span className="fv-badge fv-badge-green">Verified</span>
                      </div>
                      {work.proofLink && (
                        <a href={work.proofLink} target="_blank" rel="noreferrer" style={{ color: "#1DBF73", fontSize: "13px", textDecoration: "none" }}>
                          View proof ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="fv-panel" style={{ marginBottom: 0 }}>
              <h2 className="fv-panel-title">Completed Orders</h2>
              {completedOrders.length === 0 ? (
                <p style={{ color: "#74767e", margin: 0 }}>No completed orders visible yet.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {completedOrders.slice(0, 6).map((order) => (
                    <div key={order.id} style={{ display: "flex", justifyContent: "space-between", gap: "12px", border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px 14px", background: "#fff", flexWrap: "wrap" }}>
                      <div>
                        <div style={{ fontWeight: 600, color: "#222325", marginBottom: "4px" }}>{order.gigTitle}</div>
                        <div style={{ fontSize: "12px", color: "#74767e" }}>{order.packageName} package</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 700, color: "#111827" }}>₹{order.amount}</div>
                        <div style={{ fontSize: "12px", color: "#74767e" }}>{new Date(order.createdAt).toLocaleDateString("en-IN")}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
