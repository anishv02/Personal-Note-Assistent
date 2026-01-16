import { Ollama } from "ollama"
import { index } from "./memory/index.js"
import { documents } from "./memory/store.js"

const ollama = new Ollama({
  host: "http://localhost:11434"
})

/* -----------------------
   SAVE NOTE
------------------------*/
async function saveNote(text) {
  const embedding = await ollama.embeddings({
    model: "nomic-embed-text",
    prompt: text
  })

  // faiss-node expects a flat JS array (length = n_vectors * dimension).
  index.add(embedding.embedding)
  documents.push(text)

  console.log("✅ Saved:", text)
}

/* -----------------------
   ASK AI (RAG)
------------------------*/
async function askAI(question) {
  // 1️⃣ Embed the question
  const embedding = await ollama.embeddings({
    model: "nomic-embed-text",
    prompt: question
  })

  // 2️⃣ Retrieve similar notes from FAISS
  const k = 3
  const result = index.search(embedding.embedding, k)

  // Normalize labels shape: could be nested array for multiple queries or flat for single query
  const labels = Array.isArray(result.labels[0]) ? result.labels[0] : Array.from(result.labels)
  const context = labels
    .map(id => documents[id])
    .join("\n")

  // 3️⃣ Inject context into LLM prompt
  const prompt = `
You are a personal notes assistant.
Use ONLY the notes below to answer.

Notes:
${context}

Question:
${question}

Answer clearly and concisely.
`

  // 4️⃣ Generate answer
  const response = await ollama.generate({
    model: "llama3",
    prompt
  })

  console.log("\n🤖 AI Answer:\n", response.response)
}

/* -----------------------
   DEMO
------------------------*/
await saveNote("Gym at 7pm on Monday")
await saveNote("Team meeting with client on Friday evening")
await saveNote("Buy protein powder after workout")

await askAI("What are my fitness plans?")
