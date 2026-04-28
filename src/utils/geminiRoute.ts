import { GoogleGenerativeAI } from "@google/generative-ai";

export type LatLng = { lat: number; lng: number };

export type AIRouteResponse = {
  path: LatLng[];
  reasoning: string;
};

export type RiskAssessment = {
  isRisky: boolean;
  riskyPoints: LatLng[];
  reasoning: string;
};

export async function getGeminiLatLngArray(prompt: string): Promise<LatLng[]> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!apiKey) {
    throw new Error("Missing VITE_GEMINI_API_KEY");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: getModelName(),
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.3,
    },
  });

  const result = await model.generateContent(
    [
      prompt,
      `Return ONLY valid JSON as an array of {"lat": number, "lng": number}.`,
      `Do not wrap in markdown.`,
    ].join("\n"),
  );
  const text = result.response.text();

  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Gemini did not return a JSON array");
  }

  const slice = text.slice(start, end + 1);
  let parsed: unknown;
  try {
    parsed = JSON.parse(slice) as unknown;
  } catch {
    throw new Error("Failed to parse Gemini JSON array");
  }

  if (!Array.isArray(parsed) || !parsed.every(isLatLng)) {
    throw new Error("Gemini returned an invalid coordinate array");
  }

  const coords = parsed as LatLng[];
  if (coords.length >= 10) return coords.slice(0, 10);
  if (coords.length >= 2) {
    const out: LatLng[] = [];
    for (let i = 0; i < 10; i++) {
      const idx = Math.round((i * (coords.length - 1)) / 9);
      out.push(coords[idx]!);
    }
    return out;
  }
  throw new Error("Gemini returned too few coordinates");
}

function extractJsonObject(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  const slice = text.slice(start, end + 1);
  try {
    return JSON.parse(slice) as unknown;
  } catch {
    return null;
  }
}

function getModelName() {
  return (import.meta.env.VITE_GEMINI_MODEL as string | undefined) || "gemini-1.5-flash";
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object";
}

function isLatLng(v: unknown): v is LatLng {
  if (!isRecord(v)) return false;
  const lat = v.lat;
  const lng = v.lng;
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  );
}

export async function getAIRoute(
  origin: LatLng,
  destination: LatLng,
  isMonsoonMode: boolean,
): Promise<AIRouteResponse> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!apiKey) {
    throw new Error("Missing VITE_GEMINI_API_KEY");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: getModelName() });

  const prompt = [
    `Suggest a route from Origin to Destination within India.`,
    `Origin: ${origin.lat}, ${origin.lng}`,
    `Destination: ${destination.lat}, ${destination.lng}`,
    `isMonsoon: ${isMonsoonMode ? "true" : "false"}`,
    `If isMonsoon is true, reroute to avoid flooding risk around Mumbai, Kerala, and Assam.`,
    `Return ONLY valid JSON (no markdown) with keys:`,
    `"path": array of {"lat": number, "lng": number} (at least 2 points),`,
    `"reasoning": string (1-2 sentences).`,
  ].join("\n");

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  const json = extractJsonObject(text);
  const rawPath = isRecord(json) ? json.path : null;
  const reasoning = isRecord(json) && typeof json.reasoning === "string" ? json.reasoning : "";

  const path =
    Array.isArray(rawPath) && rawPath.every(isLatLng)
      ? (rawPath as LatLng[])
      : [origin, destination];

  return {
    path,
    reasoning:
      reasoning || (isMonsoonMode ? "Avoids high-risk flood regions." : "Optimized for speed."),
  };
}

export async function assessRouteRisk(
  points: LatLng[],
  isMonsoonMode: boolean,
): Promise<RiskAssessment> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!apiKey) {
    throw new Error("Missing VITE_GEMINI_API_KEY");
  }

  if (!isMonsoonMode) {
    return { isRisky: false, riskyPoints: [], reasoning: "Monsoon mode is off." };
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: getModelName() });

  const prompt = [
    `You are a logistics routing risk assessor for India.`,
    `Given a candidate route represented as a list of coordinates, identify whether the route passes near high flood-risk regions during monsoon.`,
    `Consider Mumbai, Kerala, and Assam as high-risk regions for this demo.`,
    `Return ONLY valid JSON with keys:`,
    `"isRisky": boolean,`,
    `"riskyPoints": array of {"lat": number, "lng": number} (0-5 points, sampled from the input coordinates),`,
    `"reasoning": string (1-2 sentences).`,
    `Coordinates: ${JSON.stringify(points)}`,
  ].join("\n");

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  const json = extractJsonObject(text);
  const isRisky = isRecord(json) && typeof json.isRisky === "boolean" ? json.isRisky : true;
  const rawRisky = isRecord(json) ? json.riskyPoints : null;
  const reasoning = isRecord(json) && typeof json.reasoning === "string" ? json.reasoning : "";

  const riskyPoints =
    Array.isArray(rawRisky) && rawRisky.every(isLatLng) ? (rawRisky as LatLng[]) : [];

  return {
    isRisky,
    riskyPoints,
    reasoning: reasoning || "Assessed flood risk along the route.",
  };
}
