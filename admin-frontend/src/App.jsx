import { useState } from "react";
import "./App.css";

function App() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus("");

    try {
      const response = await fetch("http://localhost:3000/broadcast", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title, body }),
      });

      const data = await response.json();
      if (data.status === "sent") {
        setStatus(`Success! Sent to ${data.tickets.length} devices.`);
        setTitle("");
        setBody("");
      } else {
        setStatus(`Error: ${data.message || "Failed to send"}`);
      }
    } catch (error) {
      setStatus(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>Admin Broadcast</h1>
      <div className="card">
        <form onSubmit={handleBroadcast}>
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Notification Title"
              required
            />
          </div>
          <div className="form-group">
            <label>Message</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Notification Body"
              rows={4}
              required
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? "Sending..." : "Send Broadcast"}
          </button>
        </form>
        {status && <div className="status">{status}</div>}
      </div>
    </div>
  );
}

export default App;
