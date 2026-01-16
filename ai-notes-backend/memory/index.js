import faiss from "faiss-node"

const DIMENSION = 768

export const index = new faiss.IndexFlatL2(DIMENSION)

// Simple helper to add a single vector to the index.
// faiss-node accepts a plain JS array for a single vector (length = DIMENSION).
export function addVector(vector) {
  // If a typed array was passed, convert to plain array
  const arr = Array.isArray(vector) ? vector : Array.from(vector)
  if (arr.length !== DIMENSION) {
    throw new Error(`Vector length must be ${DIMENSION}, got ${arr.length}`)
  }

  // Add the single vector to the index. faiss-node will update ntotal.
  // faiss-node accepts a plain JS array for a single vector (length = DIMENSION).
  index.add(arr)
}
