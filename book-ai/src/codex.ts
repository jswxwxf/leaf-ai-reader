import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, dirname } from "node:path";

export class CodexError extends Error {
  readonly status: 502 | 503 | 504;

  constructor(message: string, status: 502 | 503 | 504) {
    super(message);
    this.status = status;
  }
}

export function runCodex(prompt: string, options: { input?: string; imagePath?: string } = {}): Promise<string> {
  const model = process.env.BOOK_AI_MODEL || "gpt-5.6-luna";
  if (!/^[a-zA-Z0-9._:/-]+$/.test(model)) {
    throw new CodexError("BOOK_AI_MODEL contains unsupported characters.", 503);
  }

  const isWindows = process.platform === "win32";
  const imagePath = options.imagePath;
  const imageArgument = isWindows && imagePath ? basename(imagePath) : imagePath;
  if (isWindows && imageArgument && !/^[a-zA-Z0-9_][a-zA-Z0-9._-]*$/.test(imageArgument)) {
    throw new CodexError("The image filename contains unsupported characters.", 503);
  }
  const cwd = isWindows && imagePath ? dirname(imagePath) : tmpdir();
  const args = [
    "exec",
    "--ignore-user-config",
    "--ephemeral",
    "--sandbox", "read-only",
    "--skip-git-repo-check",
    "--model", model,
    ...(imageArgument ? ["--image", imageArgument] : []),
    "-",
  ];
  // Windows npm launchers require cmd.exe. Keep prompts and document text on stdin.
  const executable = isWindows ? "cmd.exe" : "codex";
  const executableArgs = isWindows ? ["/d", "/s", "/c", `codex ${args.join(" ")}`] : args;
  const input = options.input === undefined ? prompt : `${prompt}\n\n${options.input}`;

  return new Promise((resolve, reject) => {
    const child = execFile(executable, executableArgs, { cwd, timeout: 180_000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (!error) {
        resolve(stdout);
      } else if (error.code === "ENOENT") {
        reject(new CodexError("Codex CLI is not installed or is missing from PATH.", 503));
      } else if (error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") {
        reject(new CodexError("Codex output exceeded the buffer limit.", 502));
      } else if (error.killed) {
        reject(new CodexError("Codex request timed out.", 504));
      } else if (/\b(?:401|unauthorized|not logged in|login required)\b/i.test(stderr)) {
        reject(new CodexError("Codex CLI authentication failed. Run codex login.", 503));
      } else if (/\b(?:model_not_found|model_not_in_accessible_catalog)\b/.test(stderr)) {
        reject(new CodexError("The configured BOOK_AI_MODEL is unavailable for the current Codex login.", 503));
      } else {
        console.warn("[book-ai] Codex exited with code", error.code);
        reject(new CodexError("Codex request failed.", 502));
      }
    });

    // execFile reports the exit error if the child closes stdin early.
    child.stdin?.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code !== "EPIPE") reject(error);
    });
    child.stdin?.end(input);
  });
}
