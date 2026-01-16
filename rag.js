#!/usr/bin/env node
// Simple wrapper so `node rag.js` at the repo root runs the backend rag script.
// This uses CommonJS so it works even if the repo root isn't an ES module.
const { spawn } = require('child_process')
const path = require('path')

const target = path.join(__dirname, 'ai-notes-backend', 'rag.js')

const child = spawn(process.execPath, [target], { stdio: 'inherit' })

child.on('exit', (code) => process.exit(code))
