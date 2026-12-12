import { createServer } from "node:http";

import app from "./app.js";
import { env } from "./config/env.js";

const server = createServer(app);

server.listen(env.port, env.host, () => {
  console.log(`DeskBoard API 실행: http://localhost:${env.port}`);
});

server.on("error", (error: NodeJS.ErrnoException) => {
  console.error("서버를 시작하지 못했습니다.", {
    code: error.code,
  });

  process.exit(1);
});

let shuttingDown = false;

function shutdown() {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  const timer = setTimeout(() => {
    server.closeAllConnections();
    process.exit(1);
  }, 10_000);

  timer.unref();

  server.close((error) => {
    clearTimeout(timer);
    process.exit(error ? 1 : 0);
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
