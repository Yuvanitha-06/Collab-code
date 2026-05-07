// server/sandbox.js — Docker sandbox execution engine
//
// Option A: Local Docker (requires Docker daemon)
// Option B: Judge0 API (cloud, no Docker needed — set JUDGE0_URL env var)

const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const axios = require('axios');

const TIMEOUT_SECONDS = 10;
const JUDGE0_URL = process.env.JUDGE0_URL; // e.g. https://judge0-ce.p.rapidapi.com

// Language ID map for Judge0
const JUDGE0_LANG_IDS = {
  javascript: 63,
  python:     71,
  cpp:        54,
  java:       62,
  typescript: 74,
  rust:       73,
  go:         60,
};

// Docker image map for local execution
const DOCKER_IMAGES = {
  javascript: 'node:18-alpine',
  python:     'python:3.11-alpine',
  cpp:        'gcc:13-alpine',
  go:         'golang:1.21-alpine',
};

/**
 * Run code in an isolated sandbox.
 * Auto-selects Judge0 (if JUDGE0_URL set) or local Docker.
 */
async function runCode(code, language = 'javascript') {
  if (JUDGE0_URL) {
    return runWithJudge0(code, language);
  }
  return runWithDocker(code, language);
}

// ── Judge0 (cloud) ───────────────────────────────────────────────────────────
async function runWithJudge0(code, language) {
  const langId = JUDGE0_LANG_IDS[language];
  if (!langId) throw new Error(`Unsupported language: ${language}`);

  const encoded = Buffer.from(code).toString('base64');

  // Submit
  const { data: submission } = await axios.post(`${JUDGE0_URL}/submissions?base64_encoded=true&wait=true`, {
    source_code: encoded,
    language_id: langId,
    cpu_time_limit: TIMEOUT_SECONDS,
    wall_time_limit: TIMEOUT_SECONDS + 5,
  }, {
    headers: {
      'Content-Type': 'application/json',
      'X-RapidAPI-Key': process.env.JUDGE0_API_KEY || '',
    },
  });

  const stdout = submission.stdout ? Buffer.from(submission.stdout, 'base64').toString() : '';
  const stderr = submission.stderr ? Buffer.from(submission.stderr, 'base64').toString() : '';
  const compileErr = submission.compile_output ? Buffer.from(submission.compile_output, 'base64').toString() : '';

  return {
    stdout,
    stderr: stderr || compileErr,
    exitCode: submission.exit_code ?? 0,
    time: submission.time,
    memory: submission.memory,
    status: submission.status?.description || 'Unknown',
  };
}

// ── Local Docker ─────────────────────────────────────────────────────────────
async function runWithDocker(code, language) {
  const image = DOCKER_IMAGES[language];
  if (!image) throw new Error(`No Docker image configured for: ${language}`);

  // Write code to temp file
  const fs = require('fs');
  const path = require('path');
  const os = require('os');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sandbox-'));

  const ext = { javascript: 'js', python: 'py', cpp: 'cpp', go: 'go' }[language] || 'txt';
  const codePath = path.join(tmpDir, `main.${ext}`);
  fs.writeFileSync(codePath, code);

  const runCmd = {
    javascript: `node /code/main.js`,
    python:     `python3 /code/main.py`,
    cpp:        `g++ /code/main.cpp -o /tmp/prog && /tmp/prog`,
    go:         `go run /code/main.go`,
  }[language];

  const dockerCmd = [
    'docker run --rm',
    '--network none',           // No internet access
    '--memory 128m',            // RAM limit
    '--cpus 0.5',               // CPU limit
    `--ulimit nofile=64:64`,    // File descriptor limit
    `--volume ${tmpDir}:/code:ro`,
    `--timeout ${TIMEOUT_SECONDS}`,
    image,
    'sh', '-c', `"${runCmd}"`,
  ].join(' ');

  try {
    const { stdout, stderr } = await Promise.race([
      execAsync(dockerCmd),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Execution timed out')), TIMEOUT_SECONDS * 1000)),
    ]);
    return { stdout, stderr, exitCode: 0, status: 'Accepted' };
  } catch (err) {
    return { stdout: '', stderr: err.message, exitCode: 1, status: 'Runtime Error' };
  } finally {
    // Cleanup
    try { require('fs').rmSync(tmpDir, { recursive: true }); } catch {}
  }
}

module.exports = { runCode };
