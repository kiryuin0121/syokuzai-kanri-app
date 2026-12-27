// 検査用。アプリは Neon に WebSocket でつなぐので、ふつうの PostgreSQL との間を取り次ぐ。
// 使い方: node scripts/ci/neon-proxy.mjs <証明書> <鍵> [DB のポート]
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import { connect } from "node:net";
import { WebSocketServer } from "ws";

const [cert, key, port = "5432"] = process.argv.slice(2);
const server = createServer({
  cert: readFileSync(cert),
  key: readFileSync(key),
});

new WebSocketServer({ server }).on("connection", (socket) => {
  // 接続先は URL で指定されるが、見ずに、いつも手元の DB につなぐ
  const db = connect(Number(port), "localhost");
  socket.on("message", (data) => db.write(data));
  db.on("data", (data) => socket.send(data));
  socket.on("close", () => db.destroy());
  socket.on("error", () => db.destroy());
  db.on("close", () => socket.close());
  db.on("error", () => socket.close());
});

server.listen(443, "localhost");
