#!/usr/bin/env node
// Root wrapper so `node server.js` at repo root runs the backend server.
const { spawn } = require('child_process')
const path = require('path')

const target = path.join(__dirname, 'ai-notes-backend', 'server.js')

const child = spawn(process.execPath, [target], { stdio: 'inherit' })

child.on('exit', (code) => process.exit(code))
