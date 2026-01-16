import { index } from './memory/index.js'

const DIM = 768

function makeVec() {
  // create a JS array of length DIM with floats
  return Array.from({ length: DIM }, (_, i) => Math.random())
}

async function run() {
  console.log('before ntotal:', index.ntotal)
  const v = makeVec()
  try {
    index.add(v)
    console.log('after add with plain array ntotal:', index.ntotal)
  } catch (e) {
    console.error('add plain array failed:', e.message)
  }

  try {
    index.add([v])
    console.log('after add with nested array ntotal:', index.ntotal)
  } catch (e) {
    console.error('add nested array failed:', e.message)
  }

  try {
    const f = new Float32Array(v)
    index.add(f)
    console.log('after add with float32 ntotal:', index.ntotal)
  } catch (e) {
    console.error('add float32 failed:', e.message)
  }
}

run()
