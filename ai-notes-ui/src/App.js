import { useState, useEffect } from "react"
import './App.css'

const BACKEND = process.env.REACT_APP_BACKEND_URL || "http://localhost:3001"

export default function App() {
  const [note, setNote] = useState("")
  const [question, setQuestion] = useState("")
  const [answer, setAnswer] = useState("")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState(null)
  const [savedNotes, setSavedNotes] = useState([])
  const [loadingNotes, setLoadingNotes] = useState(true)

  useEffect(() => {
    // lightweight health check for the backend so users see connectivity issues early
    const check = async () => {
      try {
        const res = await fetch(`${BACKEND}/health`)
        if (res.ok) setStatus("Backend: online")
        else setStatus("Backend: unreachable")
      } catch (err) {
        setStatus("Backend: unreachable")
      }
    }
    check()
    fetchNotes()
  }, [])

  const fetchNotes = async () => {
    setLoadingNotes(true)
    try {
      const res = await fetch(`${BACKEND}/notes`)
      if (res.ok) {
        const data = await res.json()
        setSavedNotes(data.notes || [])
      }
    } catch (err) {
      console.error("Failed to fetch notes:", err)
    } finally {
      setLoadingNotes(false)
    }
  }

  const saveNote = async () => {
    const text = (note || "").trim()
    if (!text) return alert("Please enter a note before saving")

    setSaving(true)
    try {
      const res = await fetch(`${BACKEND}/note`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Server returned ${res.status}`)
      }

      setNote("")
      setStatus("Backend: online")
      await fetchNotes()
    } catch (err) {
      console.error("Save note failed:", err)
      alert(`Failed to save note: ${err.message}`)
      setStatus("Backend: unreachable")
    } finally {
      setSaving(false)
    }
  }

  const askAI = async () => {
    const q = (question || "").trim()
    console.log("Question:", q)
    if (!q) return alert("Please ask a question")

    setLoading(true)
    setAnswer("")
    try {
      const res = await fetch(`${BACKEND}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q })
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Server returned ${res.status}`)
      }

      const data = await res.json()
      setAnswer(data.answer || "No answer returned")
      setStatus("Backend: online")
    } catch (err) {
      console.error("Ask failed:", err)
      alert(`Failed to get answer: ${err.message}`)
      setStatus("Backend: unreachable")
    } finally {
      setLoading(false)
    }
  }

  const deleteNote = async (id) => {
    try {
      const res = await fetch(`${BACKEND}/note/${id}`, {
        method: "DELETE"
      })
      
      if (res.ok) {
        await fetchNotes()
      }
    } catch (err) {
      console.error("Failed to delete note:", err)
      alert(`Failed to delete note: ${err.message}`)
    }
  }

  return (
    <div className="app-container">
      <div className="app-wrapper">
        {/* Header */}
        <div className="header">
          <h1 className="title">📝 Personal AI Notes</h1>
          <p className="subtitle">
            Save your thoughts and ask questions powered by AI
          </p>
          <div className={`status-badge ${status?.includes("unreachable") ? "offline" : "online"}`}>
            <span className="status-dot"></span>
            {status || "Checking backend..."}
          </div>
        </div>

        <div className="content-grid">
          {/* Left Column - Add Note */}
          <div className="card">
            <h2 className="card-title">✍️ Create Note</h2>
            <textarea
              className="textarea"
              placeholder="Write something amazing..."
              value={note}
              onChange={e => setNote(e.target.value)}
              rows={6}
            />
            <button
              className="btn btn-primary"
              onClick={saveNote}
              disabled={saving}
            >
              {saving ? "Saving..." : "💾 Save Note"}
            </button>

            {/* Ask AI Section */}
            <div className="divider">
              <h2 className="card-title">🤖 Ask AI</h2>
              <input
                className="input"
                placeholder="Ask me anything..."
                value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyPress={e => e.key === "Enter" && askAI()}
              />
              <button
                className="btn btn-secondary"
                onClick={askAI}
                disabled={loading}
              >
                {loading ? "Thinking..." : "✨ Ask AI"}
              </button>

              {answer && (
                <div className="answer-box">
                  <h3 className="answer-title">💡 Answer</h3>
                  <p className="answer-text">{answer}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Saved Notes */}
          <div className="card notes-container">
            <h2 className="card-title sticky-header">
              📚 Saved Notes ({savedNotes.length})
            </h2>

            {loadingNotes ? (
              <div className="empty-state">Loading notes...</div>
            ) : savedNotes.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📝</div>
                <p>No notes yet. Start writing!</p>
              </div>
            ) : (
              <div className="notes-list">
                {savedNotes.map((note, idx) => (
                  <div key={note.id || idx} className="note-card">
                    <p className="note-text">
                      {note.text || note}
                    </p>
                    {note.timestamp && (
                      <div className="note-timestamp">
                        {new Date(note.timestamp).toLocaleString()}
                      </div>
                    )}
                    {note.id && (
                      <button
                        className="delete-btn"
                        onClick={() => deleteNote(note.id)}
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}