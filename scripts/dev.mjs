import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = path.join(rootDir, "backend");
const frontendDir = path.join(rootDir, "frontend");
const venvPythonBin =
  process.platform === "win32"
    ? path.join(backendDir, ".venv", "Scripts", "python.exe")
    : path.join(backendDir, ".venv", "bin", "python");
const systemPythonBin = process.platform === "win32" ? "python" : "python3";
const pythonBin = process.env.PYTHON || (existsSync(venvPythonBin) ? venvPythonBin : systemPythonBin);

function waitForExit(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
      ...options,
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(" ")} exited with code ${code}`));
      }
    });
  });
}

function isPortOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.setTimeout(700);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => resolve(false));
  });
}

async function waitForPort(port, host = "127.0.0.1", timeoutMs = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isPortOpen(port, host)) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return false;
}

function startProcess(command, args, label, options = {}) {
  const child = spawn(command, args, {
    stdio: "inherit",
    ...options,
  });
  child.on("error", (error) => {
    console.error(`${label} failed to start: ${error.message}`);
  });
  return child;
}

async function main() {
  console.log("Preparing RoboForge dev services...");
  await waitForExit(pythonBin, ["-m", "app.scripts.seed"], { cwd: backendDir });

  const backendAlreadyRunning = await isPortOpen(8000);
  let backendProcess;
  if (backendAlreadyRunning) {
    console.log("Backend already running on http://127.0.0.1:8000");
  } else {
    console.log("Starting backend on http://127.0.0.1:8000");
    backendProcess = startProcess(
      pythonBin,
      ["-m", "uvicorn", "app.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000"],
      "Backend",
      { cwd: backendDir },
    );

    const backendReady = await waitForPort(8000);
    if (!backendReady) {
      throw new Error("Backend did not become ready on port 8000.");
    }
  }

  if (await isPortOpen(3000)) {
    console.log("Frontend already running on http://localhost:3000");
    return;
  }

  console.log("Starting frontend on http://localhost:3000");
  const nextBin = path.join(frontendDir, "node_modules", "next", "dist", "bin", "next");
  if (!existsSync(nextBin)) {
    throw new Error("Next.js is not installed. Run `npm install` inside the frontend folder first.");
  }

  const frontendProcess = startProcess(process.execPath, [nextBin, "dev"], "Frontend", { cwd: frontendDir });

  const shutdown = () => {
    frontendProcess.kill();
    if (backendProcess) {
      backendProcess.kill();
    }
  };

  frontendProcess.on("error", () => {
    if (backendProcess) {
      backendProcess.kill();
    }
    process.exit(1);
  });

  frontendProcess.on("exit", (code, signal) => {
    if (backendProcess) {
      backendProcess.kill();
    }
    if (signal) {
      process.exit(0);
    }
    process.exit(code ?? 0);
  });

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
