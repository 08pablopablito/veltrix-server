import express from "express";
import { WebSocketServer } from "ws";

const app = express();
const PORT = process.env.PORT || 3000;

// Servir archivos estáticos (opcional si quieres servir el cliente)
app.get("/", (req, res) => {
  res.send("Servidor Veltrix multijugador activo ✅");
});

const server = app.listen(PORT, () => {
  console.log(`Servidor Veltrix corriendo en puerto ${PORT}`);
});

const wss = new WebSocketServer({ server });

/* Estructura de jugadores conectados */
const players = new Map();

wss.on("connection", (ws) => {
  console.log("🟢 Jugador conectado");
  const id = Date.now().toString();
  players.set(id, ws);

  // Notificar conexión
  broadcast({ type: "player_joined", id, total: players.size });

  ws.on("message", (msg) => {
    try {
      const data = JSON.parse(msg);
      handleMessage(id, data);
    } catch (err) {
      console.error("Error al procesar mensaje:", err);
    }
  });

  ws.on("close", () => {
    console.log("🔴 Jugador desconectado:", id);
    players.delete(id);
    broadcast({ type: "player_left", id, total: players.size });
  });
});

/* Enviar mensaje a todos los clientes */
function broadcast(data) {
  const message = JSON.stringify(data);
  for (const ws of players.values()) {
    if (ws.readyState === ws.OPEN) ws.send(message);
  }
}

/* Procesar mensajes */
function handleMessage(id, data) {
  switch (data.type) {
    case "update_position":
      broadcast({ type: "update_position", id, x: data.x, y: data.y });
      break;
    case "player_action":
      broadcast({ type: "player_action", id, action: data.action });
      break;
    default:
      console.log("Mensaje desconocido:", data);
  }
}