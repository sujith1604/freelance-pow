import React, { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api";
import getSocket from "../socket";

function Chat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const notificationTimer = useRef(null);

  const [messages, setMessages] = useState([]);
  const [user, setUser] = useState(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(true);

  const myUserId = localStorage.getItem("userId");
  const token = localStorage.getItem("token");
  const isSelfChat = myUserId && id === myUserId;

  const loadConversation = useCallback(async () => {
    if (!id || isSelfChat) return;
    try {
      setLoading(true);
      const [msgRes, userRes] = await Promise.all([
        API.get(`/chat/${id}`),
        API.get(`/auth/user/${id}`),
      ]);
      setMessages(Array.isArray(msgRes.data) ? msgRes.data : []);
      setUser(userRes.data);
    } catch (err) {
      console.log(err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  }, [id, isSelfChat]);

  useEffect(() => {
    loadConversation();
  }, [loadConversation]);

  useEffect(() => {
    if (isSelfChat) return undefined;

    const socket = getSocket();
    socket.auth = { token, userId: myUserId };
    if (!socket.connected) {
      socket.connect();
    }

    if (myUserId) {
      socket.emit("joinRoom", myUserId);
      socket.emit("joinConversation", { userId: myUserId, peerId: id });
    }

    const clearNotification = () => {
      if (notificationTimer.current) clearTimeout(notificationTimer.current);
      notificationTimer.current = null;
    };

    const showNotification = (message) => {
      clearNotification();
      setNotification(message);
      notificationTimer.current = setTimeout(() => setNotification(null), 2500);
    };

    const handleNewMessage = (msg) => {
      const senderId = String(msg.senderId?._id || msg.senderId);
      const receiverId = String(msg.receiverId?._id || msg.receiverId);
      const relevant =
        (senderId === String(id) && receiverId === String(myUserId)) ||
        (senderId === String(myUserId) && receiverId === String(id));

      if (!relevant) return;

      setMessages((prev) => {
        const exists = prev.some((item) => item._id === msg._id);
        if (exists) return prev;

        const withoutPending = prev.filter(
          (item) => !(item.pending && item.text === msg.text && String(item.receiverId) === receiverId)
        );
        return [...withoutPending, msg];
      });

      if (senderId === String(id)) {
        showNotification(`New message from ${user?.name || "them"}`);
      }
    };

    const handleReconnect = () => {
      socket.emit("joinRoom", myUserId);
      socket.emit("joinConversation", { userId: myUserId, peerId: id });
      loadConversation();
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("connect", handleReconnect);

    return () => {
      clearNotification();
      socket.off("newMessage", handleNewMessage);
      socket.off("connect", handleReconnect);
    };
  }, [id, isSelfChat, loadConversation, myUserId, token, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => () => {
    if (notificationTimer.current) clearTimeout(notificationTimer.current);
  }, []);

  const sendMessage = useCallback(async () => {
    if (!text.trim() || sending || isSelfChat) return;

    const optimisticMessage = {
      _id: `temp-${Date.now()}`,
      senderId: myUserId,
      receiverId: id,
      text: text.trim(),
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setSending(true);
    const submittedText = text.trim();
    setText("");

    try {
      const res = await API.post(`/chat/${id}`, { text: submittedText });
      setMessages((prev) => {
        const withoutPending = prev.filter((item) => item._id !== optimisticMessage._id);
        const exists = withoutPending.some((item) => item._id === res.data?._id);
        return exists ? withoutPending : [...withoutPending, res.data];
      });
      inputRef.current?.focus();
    } catch (err) {
      console.log(err.response?.data || err.message);
      setMessages((prev) => prev.filter((item) => item._id !== optimisticMessage._id));
      setText(submittedText);
    } finally {
      setSending(false);
    }
  }, [id, isSelfChat, myUserId, sending, text]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getInitial = (name) => (name ? name[0].toUpperCase() : "?");

  if (isSelfChat) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f5f5", fontFamily: "Inter, sans-serif", padding: "24px" }}>
        <div style={{ textAlign: "center", maxWidth: "420px", background: "#fff", border: "1px solid #dadbdd", borderRadius: "12px", padding: "32px" }}>
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>💬</div>
          <h2 style={{ margin: "0 0 8px", color: "#222325", fontSize: "22px" }}>Self-chat is disabled</h2>
          <p style={{ margin: "0 0 20px", color: "#74767e", lineHeight: 1.6 }}>
            You cannot start a conversation with your own account.
          </p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <button className="fv-btn fv-btn-green" onClick={() => navigate("/users")}>Browse Freelancers</button>
            <button className="fv-btn fv-btn-ghost" onClick={() => navigate(-1)}>Go Back</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #dadbdd; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #c5c6c9; }
        .msg-mine { animation: slideInRight 0.2s ease forwards; }
        .msg-theirs { animation: slideInLeft 0.2s ease forwards; }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(10px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-10px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .chat-input-wrapper {
          flex: 1;
          display: flex;
          align-items: center;
          background: #fff;
          border: 1px solid #dadbdd;
          border-radius: 8px;
          padding: 10px 16px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .chat-input-wrapper:focus-within {
          border-color: #1DBF73;
          box-shadow: 0 0 0 3px rgba(29, 191, 115, 0.15);
        }
      `}</style>

      <div style={{ minHeight: "100vh", background: "#f5f5f5", display: "flex", flexDirection: "column", fontFamily: "Inter, sans-serif" }}>
        <nav className="fv-nav" style={{ padding: "14px 24px", position: "sticky", top: 0, zIndex: 100, boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
          <button
            className="fv-btn fv-btn-ghost"
            style={{ padding: "6px 12px", border: "1px solid #dadbdd", borderRadius: "6px" }}
            onClick={() => navigate(-1)}
          >
            ← Back
          </button>

          <div style={{ flex: 1 }} />

          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "12px", background: "#f9fafb", padding: "6px 16px", borderRadius: "30px", border: "1px solid #dadbdd" }}>
              {user.profilePic ? (
                <img
                  src={`http://localhost:3001${user.profilePic}`}
                  alt={user.name}
                  style={{ width: "32px", height: "32px", borderRadius: "50%", objectFit: "cover" }}
                />
              ) : (
                <div style={{
                  width: "32px", height: "32px", borderRadius: "50%",
                  background: "linear-gradient(135deg, #1DBF73, #1a5c4a)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", fontWeight: 700, color: "#fff"
                }}>
                  {getInitial(user.name)}
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "14px", fontWeight: 700, color: "#222325", lineHeight: "1.2" }}>{user.name}</span>
                <span style={{ fontSize: "11px", color: "#1DBF73", fontWeight: 600 }}>
                  Real-time chat active
                </span>
              </div>
            </div>
          ) : (
            <div style={{ width: "120px", height: "36px", background: "#f0f0f0", borderRadius: "20px" }} />
          )}
        </nav>

        <div style={{ flex: 1, display: "flex", justifyContent: "center", padding: "24px", maxWidth: "900px", margin: "0 auto", width: "100%" }}>
          <div style={{
            width: "100%", background: "#fff", display: "flex", flexDirection: "column",
            borderRadius: "12px", border: "1px solid #dadbdd", boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
            overflow: "hidden", position: "relative"
          }}>
            {notification && (
              <div style={{
                position: "absolute", top: "18px", left: "50%", transform: "translateX(-50%)",
                background: "#222325", color: "#fff", padding: "10px 20px", borderRadius: "8px",
                fontSize: "13px", fontWeight: 600, zIndex: 99, boxShadow: "0 4px 12px rgba(0,0,0,0.15)"
              }}>
                {notification}
              </div>
            )}

            <div style={{ flex: 1, padding: "24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px", backgroundColor: "#fff" }}>
              {loading ? (
                <div style={{ textAlign: "center", color: "#74767e", marginTop: "40px", fontSize: "14px" }}>
                  Loading conversation...
                </div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign: "center", color: "#74767e", marginTop: "40px", fontSize: "14px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <span style={{ fontSize: "36px", marginBottom: "8px", opacity: 0.5 }}>👋</span>
                  Send a message to start the conversation
                </div>
              ) : (
                messages.map((m, i) => {
                  const senderId = String(m.senderId?._id || m.senderId);
                  const isMine = senderId === String(myUserId);
                  return (
                    <div
                      key={m._id || i}
                      className={isMine ? "msg-mine" : "msg-theirs"}
                      style={{
                        display: "flex", flexDirection: "column",
                        alignItems: isMine ? "flex-end" : "flex-start",
                        marginBottom: "6px"
                      }}
                    >
                      <div
                        style={{
                          maxWidth: "75%",
                          padding: "12px 16px",
                          borderRadius: isMine ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                          background: isMine ? "#1DBF73" : "#f5f5f5",
                          color: isMine ? "#fff" : "#222325",
                          border: isMine ? "none" : "1px solid #e4e5e7",
                          opacity: m.pending ? 0.7 : 1,
                        }}
                      >
                        <div style={{ fontSize: "14px", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{m.text}</div>
                        <div style={{ marginTop: "6px", fontSize: "11px", opacity: 0.8, textAlign: "right" }}>
                          {m.pending ? "Sending..." : formatTime(m.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <div style={{ padding: "16px 24px", background: "#fafafa", borderTop: "1px solid #dadbdd", display: "flex", gap: "12px", alignItems: "flex-end" }}>
              <div className="chat-input-wrapper">
                <textarea
                  ref={inputRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message..."
                  rows={1}
                  style={{
                    flex: 1, border: "none", outline: "none", background: "transparent",
                    resize: "none", fontSize: "14px", color: "#222325", minHeight: "22px", maxHeight: "120px"
                  }}
                />
              </div>
              <button
                className="fv-btn fv-btn-green"
                onClick={sendMessage}
                disabled={sending || !text.trim()}
                style={{ height: "44px", padding: "0 20px", borderRadius: "8px", fontWeight: 600, fontSize: "14px", alignSelf: "flex-end" }}
              >
                {sending ? "Sending..." : "Send"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Chat;
