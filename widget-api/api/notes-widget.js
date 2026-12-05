let cachedNotesPayload = {
  header: "NOTE",
  notes: "Nessuna nota salvata.",
  items: [],
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
      const items = Array.isArray(body.notes) ? body.notes : [];
      const formattedText =
        items.length > 0
          ? items.map((n) => `[${n.time}] ${n.text}`).join("\n")
          : "Nessuna nota salvata.";

      cachedNotesPayload = {
        header: `NOTE (${items.length})`,
        notes: formattedText,
        items,
      };

      return res.status(200).json({ ok: true, count: items.length });
    } catch (err) {
      return res.status(400).json({ ok: false, error: "Payload non valido" });
    }
  }

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(cachedNotesPayload);
  }

  return res.status(405).json({ error: "Metodo non consentito" });
}
