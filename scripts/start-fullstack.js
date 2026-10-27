#!/usr/bin/env node
/**
 * SafePaws AI — Full-Stack Launcher
 * Launches both the FastAPI AI microservice (port 8000) and the Expo Metro Bundler (port 8081)
 * simultaneously with automatic LAN IP discovery for mobile phones and remote laptops.
 */

const { spawn, execSync } = require('child_process');
const os = require('os');
const path = require('path');

// Determine Local LAN IP address for phone/laptop connectivity
function getLanIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const lanIp = getLanIp();
const rootDir = path.resolve(__dirname, '..');

console.log('================================================================');
console.log('                 🐾 SafePaws AI — Full Stack Launcher            ');
console.log('================================================================');
console.log(`📡 Local Machine:           http://localhost:8081`);
console.log(`📱 Mobile Phone / LAN:      http://${lanIp}:8081`);
console.log(`🧠 AI Vision Microservice:  http://${lanIp}:8000`);
console.log('================================================================\n');

// Check if Python and FastAPI dependencies are available
let pythonCmd = null;
for (const cmd of ['python', 'python3']) {
  try {
    execSync(`${cmd} -c "import fastapi, uvicorn; print('ok')"`, { stdio: 'ignore' });
    pythonCmd = cmd;
    break;
  } catch (e) {
    // Try next
  }
}

const processes = [];

if (pythonCmd) {
  console.log(`[SafePaws] Starting FastAPI AI Vision Microservice on 0.0.0.0:8000...`);
  const backend = spawn(pythonCmd, ['-m', 'uvicorn', 'backend.ai_service.main:app', '--host', '0.0.0.0', '--port', '8000'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: true,
  });
  processes.push(backend);
} else {
  console.log(`[SafePaws] Note: Python FastAPI dependencies not found.`);
  console.log(`[SafePaws] Running with Client-Side AI Vision Engine (100% functional offline & cross-platform).\n`);
}

console.log(`[SafePaws] Starting Expo Bundler...`);
const expo = spawn('npx', ['expo', 'start'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: true,
});
processes.push(expo);

// Handle clean shutdown
function cleanup() {
  console.log('\n[SafePaws] Shutting down all processes...');
  for (const proc of processes) {
    try {
      if (process.platform === 'win32') {
        execSync(`taskkill /pid ${proc.pid} /T /F`, { stdio: 'ignore' });
      } else {
        proc.kill('SIGTERM');
      }
    } catch {
      // Ignore
    }
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
