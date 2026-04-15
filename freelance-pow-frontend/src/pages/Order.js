import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useMemo, useState, useEffect } from "react";
import API from "../api";
import { normalizeGig } from "../utils/marketplace";

function Order() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentUserId = localStorage.getItem("userId");
  const [status, setStatus] = useState("");
  const [gig, setGig] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPackage, setSelectedPackage] = useState(searchParams.get("package") || "Basic");

  useEffect(() => {
    const requestedGigId = searchParams.get("gigId");
    const endpoint = requestedGigId ? `/gigs/${requestedGigId}` : `/gigs/${id}`;

    setPageLoading(true);
    setError("");
    API.get(endpoint)
      .then((res) => {
        const normalized = normalizeGig(res.data);
        setGig(normalized);
        const requestedPackage = searchParams.get("package");
        const validPackage = normalized.packages.find((pkg) => pkg.name === requestedPackage);
        setSelectedPackage(validPackage?.name || normalized.packages[0]?.name || "Basic");
      })
      .catch((err) => {
        console.error("Error fetching gig:", err);
        setGig(null);
        setError(err.response?.data?.message || "Unable to load this freelancer's active service.");
      })
      .finally(() => setPageLoading(false));
  }, [id, searchParams]);

  const chosenPackage = useMemo(
    () => gig?.packages.find((pkg) => pkg.name === selectedPackage) || gig?.packages[0],
    [gig, selectedPackage]
  );

  const createOrder = async () => {
    if (currentUserId && currentUserId === id) {
      alert("You cannot hire yourself.");
      return;
    }
    if (!gig || !chosenPackage) {
      alert("Cannot create order: this freelancer does not have an active service yet.");
      return;
    }
    if (String(gig.userId?._id || gig.userId) === String(currentUserId)) {
      alert("You cannot hire yourself.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        amount: chosenPackage.price || gig.price || 500,
        gigId: gig._id,
        sellerId: gig.userId?._id || gig.userId || id,
        packageName: chosenPackage.name,
        packageDetails: {
          name: chosenPackage.title,
          price: chosenPackage.price,
          deliveryDays: chosenPackage.deliveryDays,
          revisions: chosenPackage.revisions,
          features: chosenPackage.features,
        },
        title: gig.title,
      };

      const res = await API.post(`/orders/${id}`, payload);
      const { orderId, amount, currency, key, internalOrderId } = res.data;

      if (!key) {
        throw new Error("Razorpay key is missing from the server configuration.");
      }

      if (!window.Razorpay) {
        throw new Error("Razorpay checkout failed to load. Please refresh and try again.");
      }

      const options = {
        key,
        amount,
        currency,
        name: "FreelancePOW",
        description: `${gig.title} • ${chosenPackage.title}`,
        order_id: orderId,
        handler: async function (response) {
          try {
            const verificationPayload = {
              ...response,
              internalOrderId,
              gigId: gig._id,
              sellerId: gig.userId?._id || gig.userId || id,
              buyerId: currentUserId,
              packageName: chosenPackage.name,
              packageDetails: chosenPackage,
              amount: chosenPackage.price || gig.price || 500,
              title: gig.title,
            };
            await API.post("/orders/verify", verificationPayload);
            setStatus("success");
          } catch (err) {
            console.error("Payment verification failed:", err);
            setStatus("failed");
          }
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
        theme: { color: "#1DBF73" },
      };

      const razor = new window.Razorpay(options);
      razor.open();
    } catch (err) {
      console.error("Order Creation Error:", err);
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Order creation failed. Please check that the freelancer has an active service.";
      alert(msg);
      setStatus("failed");
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#74767e", fontFamily: "Inter, sans-serif" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "36px", marginBottom: "12px" }}>⏳</div>
          Loading order details...
        </div>
      </div>
    );
  }

  if (error || !gig) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#74767e", fontFamily: "Inter, sans-serif", padding: "24px" }}>
        <div style={{ textAlign: "center", maxWidth: "420px", background: "#fff", border: "1px solid #dadbdd", borderRadius: "12px", padding: "32px" }}>
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>⚠️</div>
          <h2 style={{ margin: "0 0 8px", color: "#222325", fontSize: "22px" }}>Order unavailable</h2>
          <p style={{ margin: "0 0 20px", lineHeight: 1.6 }}>
            {error || "This freelancer does not have an active service available for checkout."}
          </p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <button className="fv-btn fv-btn-green" onClick={() => navigate("/users")}>Browse Freelancers</button>
            <button className="fv-btn fv-btn-ghost" onClick={() => navigate(-1)}>Go Back</button>
          </div>
        </div>
      </div>
    );
  }

  if (String(gig.userId?._id || gig.userId) === String(currentUserId)) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#74767e", fontFamily: "Inter, sans-serif", padding: "24px" }}>
        <div style={{ textAlign: "center", maxWidth: "420px", background: "#fff", border: "1px solid #dadbdd", borderRadius: "12px", padding: "32px" }}>
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>🛑</div>
          <h2 style={{ margin: "0 0 8px", color: "#222325", fontSize: "22px" }}>Self-hiring is disabled</h2>
          <p style={{ margin: "0 0 20px", lineHeight: 1.6 }}>
            You cannot place an order on your own service.
          </p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <button className="fv-btn fv-btn-green" onClick={() => navigate("/dashboard")}>Go to Dashboard</button>
            <button className="fv-btn fv-btn-ghost" onClick={() => navigate("/users")}>Browse Freelancers</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f5f5f5", fontFamily: "Inter, sans-serif" }}>
      <nav className="fv-nav">
        <span className="fv-logo" style={{ cursor: "pointer" }} onClick={() => navigate("/")}>
          Freelance<span>POW</span>
        </span>
        <div style={{ flex: 1 }} />
        <button className="fv-btn fv-btn-ghost" onClick={() => navigate(-1)}>← Back</button>
      </nav>

      <div style={{ maxWidth: 760, margin: "44px auto", padding: "0 24px" }}>
        {status === "success" ? (
          <div style={{
            background: "#fff", border: "1px solid #dadbdd", borderRadius: "12px",
            padding: "48px", textAlign: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          }}>
            <div style={{ fontSize: "64px", marginBottom: "16px" }}>🎉</div>
            <h2 style={{ fontSize: "24px", fontWeight: 700, color: "#222325", marginBottom: "8px" }}>
              Payment Successful!
            </h2>
            <p style={{ color: "#74767e", fontSize: "15px", marginBottom: "28px" }}>
              Your order was paid and submitted with package details so it can appear in order history for both sides.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
              <button className="fv-btn fv-btn-green" onClick={() => navigate("/dashboard")}>
                Go to Dashboard
              </button>
              <button className="fv-btn fv-btn-ghost" onClick={() => navigate(`/profile/${gig.userId?._id || gig.userId}`)}>
                View Seller Profile
              </button>
            </div>
          </div>
        ) : status === "failed" ? (
          <div style={{
            background: "#fff", border: "1px solid #f5c6c6", borderRadius: "12px",
            padding: "48px", textAlign: "center",
          }}>
            <div style={{ fontSize: "64px", marginBottom: "16px" }}>❌</div>
            <h2 style={{ fontSize: "22px", fontWeight: 700, color: "#c62828", marginBottom: "8px" }}>
              Payment Failed
            </h2>
            <p style={{ color: "#74767e", fontSize: "14px", marginBottom: "24px" }}>
              Something went wrong. Please try again.
            </p>
            <button className="fv-btn fv-btn-green" onClick={() => setStatus("")}>
              Try Again
            </button>
          </div>
        ) : (
          <div style={{
            background: "#fff", border: "1px solid #dadbdd", borderRadius: "10px",
            overflow: "hidden", boxShadow: "0 2px 16px rgba(0,0,0,0.08)",
          }}>
            <div style={{ background: "linear-gradient(135deg, #1a5c4a, #13544e)", padding: "24px", color: "#fff" }}>
              <p style={{ margin: "0 0 4px", fontSize: "12px", opacity: 0.75, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Confirm Your Order
              </p>
              <h1 style={{ fontSize: "22px", fontWeight: 700, margin: 0 }}>
                {gig.title || "Freelance Service"}
              </h1>
            </div>

            <div style={{ padding: "28px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "24px" }}>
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
                        borderRadius: "10px",
                        padding: "14px",
                        background: active ? "#f5fcf8" : "#fff",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ fontWeight: 700, color: "#222325", marginBottom: "6px" }}>{pkg.title}</div>
                      <div style={{ fontSize: "13px", color: "#74767e", marginBottom: "10px" }}>{pkg.description}</div>
                      <div style={{ fontSize: "18px", fontWeight: 800, color: "#1DBF73" }}>₹{pkg.price}</div>
                    </button>
                  );
                })}
              </div>

              <div style={{ marginBottom: "24px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f0f0f0", fontSize: "14px" }}>
                  <span style={{ color: "#74767e" }}>Service</span>
                  <span style={{ fontWeight: 600, color: "#222325" }}>{gig.title || "—"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f0f0f0", fontSize: "14px" }}>
                  <span style={{ color: "#74767e" }}>Package</span>
                  <span style={{ fontWeight: 600, color: "#222325" }}>{chosenPackage?.title || "—"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f0f0f0", fontSize: "14px" }}>
                  <span style={{ color: "#74767e" }}>Seller</span>
                  <span style={{ fontWeight: 600, color: "#222325" }}>{gig.userId?.name || "—"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", fontSize: "16px" }}>
                  <span style={{ fontWeight: 700, color: "#222325" }}>Total</span>
                  <span style={{ fontWeight: 800, color: "#1DBF73", fontSize: "20px" }}>₹{chosenPackage?.price || gig.price || 500}</span>
                </div>
              </div>

              <div style={{ background: "#f9fafb", borderRadius: "8px", padding: "14px 16px", marginBottom: "20px" }}>
                {[
                  `⏱ Delivery in ${chosenPackage?.deliveryDays || 1} day(s)`,
                  `🔁 ${chosenPackage?.revisions} revision(s) included`,
                  "🧾 Order metadata is sent with payment verification",
                  "🔒 100% secure payment via Razorpay",
                ].map((item) => (
                  <div key={item} style={{ fontSize: "12px", color: "#74767e", marginBottom: "6px", display: "flex", gap: "8px" }}>
                    {item}
                  </div>
                ))}
              </div>

              <button
                className="fv-btn fv-btn-green"
                onClick={createOrder}
                disabled={loading}
                style={{ width: "100%", padding: "14px", fontSize: "16px" }}
              >
                {loading ? "Processing…" : `Confirm & Pay ₹${chosenPackage?.price || gig.price || 500}`}
              </button>

              <p style={{ textAlign: "center", fontSize: "12px", color: "#aaa", marginTop: "12px" }}>
                You won't be charged until you click Confirm & Pay
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Order;
