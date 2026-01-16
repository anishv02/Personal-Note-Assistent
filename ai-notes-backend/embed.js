import { Ollama } from "ollama"

const ollama = new Ollama({
  host: "http://localhost:11434"
})

const text = "Workout in the evening"

const run = async () => {
  const result = await ollama.embeddings({
    model: "nomic-embed-text",
    prompt: text
  })

  console.log("Text:", text)
  console.log("Embedding length:", result.embedding.length)
  console.log("First 10 numbers:", result.embedding.slice(0, 10))
}

run()
