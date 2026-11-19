import { createServer } from "node:http";
import next from "next";
import { loadEnvConfig } from "@next/env";
import { Server as SocketServer } from "socket.io";
import { attachRealtime } from "./server/socket";

const dev = process.env.NODE_ENV !== "production";
loadEnvConfig(process.cwd(), dev);

const port = Number(process.env.PORT ?? 3000);
const hostname = process.env.HOSTNAME ?? "localhost";

async function main() {
  const app = next({ dev, hostname, port });
  const handle = app.getRequestHandler();
  await app.prepare();

  const httpServer = createServer((req, res) => {
    handle(req, res);
  });

  const io = new SocketServer(httpServer, {
    serveClient: false,
    pingInterval: 20_000,
    pingTimeout: 20_000,
  });

  attachRealtime(io);

  httpServer.listen(port, () => {
    console.log(`\n  ⚔  Pixel VTT ready at http://${hostname}:${port} (${dev ? "dev" : "production"})\n`);
  });

  const shutdown = async () => {
    io.close();
    httpServer.close();
    await app.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
