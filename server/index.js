import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config({ path: ".env.local" });
dotenv.config();

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(
  cors({
    origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/],
    credentials: false,
  }),
);

function isRecord(v) {
  return !!v && typeof v === "object";
}

function isLatLng(v) {
  if (!isRecord(v)) return false;
  return (
    typeof v.lat === "number" &&
    typeof v.lng === "number" &&
    Number.isFinite(v.lat) &&
    Number.isFinite(v.lng)
  );
}

function clampPath(path) {
  if (!Array.isArray(path) || !path.every(isLatLng)) return [];
  if (path.length >= 10) return path.slice(0, 10);
  if (path.length < 2) return [];
  const out = [];
  for (let i = 0; i < 10; i++) {
    const idx = Math.round((i * (path.length - 1)) / 9);
    out.push(path[idx]);
  }
  return out;
}

app.post("/api/route", async (req, res) => {
  try {
    const source = typeof req.body?.source === "string" ? req.body.source.trim() : "";
    const destination =
      typeof req.body?.destination === "string" ? req.body.destination.trim() : "";
    const isMonsoon = !!req.body?.isMonsoon;

    if (!source || !destination) {
      res.status(400).json({ error: "Missing source/destination" });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: "Missing GEMINI_API_KEY" });
      return;
    }

    const modelName = process.env.GEMINI_MODEL || "gemini-1.5-flash";
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: { responseMimeType: "application/json", temperature: 0.35 },
    });

    const prompt = [
      `Act as an Indian Logistics Optimizer.`,
      `I am traveling from ${source} to ${destination}.`,
      `Provide a standard road path as an array of 10 lat/lng coordinates.`,
      `If isMonsoon is true, provide a separate "Safe Path" that stays away from flood-prone coastal regions or low-lying basins (like North Bihar/Konkan).`,
      `Return ONLY a valid JSON object with: "standard_path", "safe_path", "risk_factor", and "alert_message".`,
      ``,
      `isMonsoon: ${isMonsoon}`,
      `JSON schema: {`,
      `  "standard_path": Array<{ "lat": number, "lng": number }>,`,
      `  "safe_path": Array<{ "lat": number, "lng": number }>,`,
      `  "risk_factor": string,`,
      `  "alert_message": string`,
      `}`,
    ].join("\n");

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start === -1 || end === -1 || end <= start) throw new Error("Invalid model JSON");
      parsed = JSON.parse(text.slice(start, end + 1));
    }

    if (!isRecord(parsed)) throw new Error("Invalid model response");

    const standard_path = clampPath(parsed.standard_path);
    const safe_path = clampPath(parsed.safe_path);
    const risk_factor = typeof parsed.risk_factor === "string" ? parsed.risk_factor : "";
    const alert_message = typeof parsed.alert_message === "string" ? parsed.alert_message : "";

    res.json({
      standard_path,
      safe_path: isMonsoon ? safe_path : [],
      risk_factor: risk_factor || (isMonsoon ? "medium" : "low"),
      alert_message:
        alert_message ||
        (isMonsoon
          ? "Monsoon mode active: prefer safer inland corridors."
          : "Clear weather: standard route is recommended."),
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Server error" });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => {
  process.stdout.write(`BharatStream server listening on http://localhost:${port}\n`);
});
