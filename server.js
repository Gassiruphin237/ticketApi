// backend/server.js
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import bodyParser from "body-parser";
import qr from "qrcode";
import { v4 as uuidv4 } from "uuid";
import cors from "cors";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "data/tickets.json");

// ✅ Autoriser les requêtes du frontend React
app.use(
  cors({
    origin: [
      "https://ticket-six-lake.vercel.app",
      "http://192.168.50.191:3000",
      "http://localhost:3000",
    ],
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

app.use(bodyParser.json());
app.use(express.static("public"));

/* --------------------------------------------------------
   📩 Enregistrer un participant et générer un QR code
-------------------------------------------------------- */
app.post("/api/register", async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res
      .status(400)
      .json({ success: false, message: "Nom et email requis" });
  }

  const id = uuidv4();
  const ticket = { id, name, email, validated: false };

  // Générer le QR code contenant l'ID
  const qrCode = await qr.toDataURL(JSON.stringify({ id }));

  // Charger les anciens tickets
  let tickets = [];
  if (fs.existsSync(DATA_FILE)) {
    tickets = JSON.parse(fs.readFileSync(DATA_FILE));
  }

  tickets.push(ticket);
  fs.writeFileSync(DATA_FILE, JSON.stringify(tickets, null, 2));

  res.json({ success: true, qrCode, ticket });
});

/* --------------------------------------------------------
   🔍 Vérifier un ticket via son QR code
-------------------------------------------------------- */
app.post("/api/verify", (req, res) => {
  const { id } = req.body;

  if (!id)
    return res.status(400).json({ success: false, message: "ID manquant" });

  const tickets = JSON.parse(fs.readFileSync(DATA_FILE));
  const ticket = tickets.find((t) => t.id === id);

  if (!ticket)
    return res
      .status(404)
      .json({ success: false, message: "Ticket invalide" });

  if (ticket.validated)
    return res.json({ success: false, message: "Déjà validé" });

  ticket.validated = true;
  fs.writeFileSync(DATA_FILE, JSON.stringify(tickets, null, 2));

  res.json({ success: true, message: "Ticket validé", ticket });
});

/* --------------------------------------------------------
   🧾 Récupérer la liste de tous les inscrits
-------------------------------------------------------- */
app.get("/api/tickets", (req, res) => {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return res.json({ success: true, tickets: [] });
    }

    const tickets = JSON.parse(fs.readFileSync(DATA_FILE));
    res.json({ success: true, tickets });
  } catch (err) {
    console.error("Erreur lecture tickets :", err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
});

/* --------------------------------------------------------
   🚀 Démarrer le serveur
-------------------------------------------------------- */
app.listen(3300, "0.0.0.0", () =>
  console.log("✅ Serveur backend lancé sur http://localhost:3300")
);
