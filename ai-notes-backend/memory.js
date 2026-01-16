import { Ollama } from "ollama"
import { index } from "./memory/index.js"
import { documents } from "./memory/store.js"

const ollama = new Ollama({
  host: "http://localhost:11434"
})

async function saveNote(text) {
  const embedding = await ollama.embeddings({
    model: "nomic-embed-text",
    prompt: text
  })

  // FAISS (faiss-node) expects a flat JavaScript array of numbers for add.
  index.add(embedding.embedding)
  documents.push(text)

  console.log("✅ Saved:", text)
}

async function searchNotes(question) {
  const embedding = await ollama.embeddings({
    model: "nomic-embed-text",
    prompt: question
  })

  const k = 2
  // Pass the plain array for the query embedding when searching.
  const result = index.search(embedding.embedding, k)

  console.log("\n🔍 Question:", question)
  console.log("📌 Relevant notes:")

  // faiss-node may return flat arrays for labels when there's a single query.
  const labels = Array.isArray(result.labels[0]) ? result.labels[0] : Array.from(result.labels)

  labels.forEach((id, i) => {
    console.log(`${i + 1}. ${documents[id]}`)
  })
}

await saveNote("Gym at 7pm on Monday")
await saveNote("Team meeting with client on Friday evening")
await saveNote("Buy protein powder after workout")

await searchNotes("What are my fitness plans?")
