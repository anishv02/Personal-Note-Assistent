import express from "express"
import cors from "cors"
import bodyParser from "body-parser"
import { Ollama } from "ollama"
import { index } from "./memory/index.js"
import { documents } from "./memory/store.js"

const app = express()
app.use(cors())
app.use(bodyParser.json())

const ollama = new Ollama({ host: "http://localhost:11434" })

// Expected embedding dimension for the `nomic-embed-text` model
const EMBEDDING_DIM = 768

/* -----------------------
   SAVE NOTE
------------------------*/
// lightweight health endpoint used by the frontend
app.get('/health', (_req, res) => res.json({ status: 'ok' }))

import { addVector } from "./memory/index.js"

app.post("/note", async (req, res) => {
  try {
    const { text } = req.body
    if (!text) return res.status(400).json({ error: "Text is required" })

    const embedding = await ollama.embeddings({
      model: "nomic-embed-text",
      prompt: text
    })

    if (!embedding || !embedding.embedding) {
      throw new Error('Invalid embedding returned from Ollama')
    }

    if (embedding.embedding.length !== EMBEDDING_DIM) {
      throw new Error("Embedding dimension mismatch")
    }

    // addVector will accept typed arrays or plain arrays; pass the plain array directly
  addVector(Array.isArray(embedding.embedding) ? embedding.embedding : Array.from(embedding.embedding))
  documents.push(text)

  // Log and return the current index size to help debug why searches return no results
  const currentTotal = (typeof index.ntotal === 'function') ? index.ntotal() : (typeof index.ntotal === 'number' ? index.ntotal : 0)
  console.log(`✅ Added note. index.ntotal=${currentTotal}, documents.length=${documents.length}`)

  res.json({ success: true, ntotal: currentTotal })

  } catch (err) {
    console.error("❌ /note error:", err)
    res.status(500).json({ error: err.message })
  }
})


/* -----------------------
   ASK AI (RAG)
------------------------*/
app.post("/ask", async (req, res) => {
  try {
    const { question } = req.body
    if (!question) return res.status(400).json({ error: "Question is required" })
    if (index.ntotal === 0) return res.json({ answer: "No notes available." })

    const embedding = await ollama.embeddings({
      model: "nomic-embed-text",
      prompt: question
    })

    if (!embedding || !embedding.embedding) {
      throw new Error('Invalid embedding returned from Ollama')
    }

    if (embedding.embedding.length !== EMBEDDING_DIM) {
      throw new Error('Embedding dimension mismatch')
    }

    const queryVec = Array.isArray(embedding.embedding) ? embedding.embedding : Array.from(embedding.embedding)

    if (queryVec.length !== EMBEDDING_DIM) throw new Error('Embedding dimension mismatch')

  // Safely derive ntotal: faiss-node exposes ntotal as a function in some builds
  const rawNt = (typeof index.ntotal === 'function') ? index.ntotal() : index.ntotal
  const ntotal = (typeof rawNt === 'number' && Number.isFinite(rawNt)) ? Math.max(0, Math.floor(rawNt)) : 0
  const k = Math.min(3, ntotal)

    if (k <= 0) return res.json({ answer: 'No notes available.' })

    let result
    try {
  // faiss-node accepts a plain JS array for a single query vector
  result = index.search(queryVec, k)
    } catch (e) {
      console.error('❌ FAISS search failed', { k, ntotal, queryVecLength: queryVec.length })
      console.error(e)
      return res.status(500).json({ error: 'Vector search failed' })
    }

    const labels = Array.isArray(result.labels[0]) ? result.labels[0] : Array.from(result.labels)

    const context = labels.map(i => documents[i]).join("\n")

    const response = await ollama.generate({
      model: "llama3",
      prompt: `
Use ONLY the notes below.
If not present, say "I don't know".

Notes:
${context}

Question:
${question}
`
    })

    res.json({ answer: response.response })

  } catch (err) {
    console.error("❌ /ask error:", err)
    res.status(500).json({ error: err.message })
  }
})




app.listen(3001, () => {
  console.log("🧠 Backend running on http://localhost:3001")
})
