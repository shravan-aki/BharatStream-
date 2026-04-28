import { useEffect, useMemo, useRef, useState } from "react";
import {
  APIProvider,
  AdvancedMarker,
  ControlPosition,
  Map,
  MapControl,
  Pin,
  Polygon,
  Polyline,
  useMap,
} from "@vis.gl/react-google-maps";
import {
  Layers,
  LocateFixed,
  Map as MapIcon,
  Mountain,
  Satellite,
  TrafficCone,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { CITIES, type City } from "./RouteForm";

type LatLng = google.maps.LatLngLiteral;

type MapType = "roadmap" | "satellite" | "terrain";

export type RouteChoice = "astar" | "ai" | null;

type FloodZone = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  radiusMeters: number;
};

const INDIA_CENTER: LatLng = { lat: 20.5937, lng: 78.9629 };

const FLOOD_ZONES: FloodZone[] = [
  { id: "mumbai", label: "Mumbai", lat: 19.076, lng: 72.8777, radiusMeters: 170_000 },
  { id: "kerala", label: "Kerala", lat: 10.3529, lng: 76.512, radiusMeters: 230_000 },
  { id: "assam", label: "Assam", lat: 26.2, lng: 92.0, radiusMeters: 260_000 },
];

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object";
}

function isLatLng(v: unknown): v is LatLng {
  return (
    isRecord(v) &&
    typeof v.lat === "number" &&
    typeof v.lng === "number" &&
    Number.isFinite(v.lat) &&
    Number.isFinite(v.lng)
  );
}

function findCity(name: string): City | undefined {
  const n = name.trim().toLowerCase();
  return CITIES.find((c) => c.name.toLowerCase() === n);
}

function toRad(v: number) {
  return (v * Math.PI) / 180;
}

function makeCirclePolygon(center: LatLng, radiusMeters: number, points = 48): LatLng[] {
  const earthRadius = 6371_000;
  const lat = toRad(center.lat);
  const lng = toRad(center.lng);
  const angularDistance = radiusMeters / earthRadius;

  const out: LatLng[] = [];
  for (let i = 0; i < points; i++) {
    const bearing = (2 * Math.PI * i) / points;

    const lat2 = Math.asin(
      Math.sin(lat) * Math.cos(angularDistance) +
        Math.cos(lat) * Math.sin(angularDistance) * Math.cos(bearing),
    );

    const lng2 =
      lng +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat),
        Math.cos(angularDistance) - Math.sin(lat) * Math.sin(lat2),
      );

    out.push({ lat: (lat2 * 180) / Math.PI, lng: (((lng2 * 180) / Math.PI + 540) % 360) - 180 });
  }
  return out;
}

function TrafficLayerController({ enabled }: { enabled: boolean }) {
  const map = useMap();
  const layerRef = useRef<google.maps.TrafficLayer | null>(null);

  useEffect(() => {
    if (!map) return;
    if (!enabled) {
      layerRef.current?.setMap(null);
      return;
    }
    if (!layerRef.current) layerRef.current = new google.maps.TrafficLayer();
    layerRef.current.setMap(map);
  }, [map, enabled]);

  return null;
}

export function IndiaMap({
  source,
  destination,
  monsoon,
  standardPath,
  aiPath,
  selectedRoute,
  onSelectRoute,
  dispatchToken,
  backendUrl,
  optimizeRequestId,
  onOptimizingChange,
  onRouteData,
}: {
  source: string;
  destination: string;
  monsoon: boolean;
  standardPath?: LatLng[];
  aiPath?: LatLng[];
  selectedRoute?: RouteChoice;
  onSelectRoute?: (choice: RouteChoice) => void;
  dispatchToken: number;
  backendUrl: string;
  optimizeRequestId: number;
  onOptimizingChange: (v: boolean) => void;
  onRouteData: (payload: {
    standard_path: LatLng[];
    safe_path: LatLng[];
    risk_factor: string;
    alert_message: string;
  }) => void;
}) {
  const a = useMemo(() => findCity(source), [source]);
  const b = useMemo(() => findCity(destination), [destination]);

  const hasBlue = !!(standardPath && standardPath.length >= 2);
  const hasOrange = !!(aiPath && aiPath.length >= 2);
  const showRoute = !!((hasBlue || hasOrange) && a && b);

  const isClient = typeof window !== "undefined";
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const [mapTypeId, setMapTypeId] = useState<MapType>("roadmap");
  const [trafficEnabled, setTrafficEnabled] = useState(false);
  const [pin, setPin] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [truckPosition, setTruckPosition] = useState<LatLng | null>(null);

  const locateMe = (map: google.maps.Map | null) => {
    if (!navigator.geolocation) {
      toast("Geolocation unavailable", { description: "Your browser does not support location." });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "Your location",
        };
        setPin(next);
        if (map) {
          map.panTo({ lat: next.lat, lng: next.lng });
          map.setZoom(Math.max(map.getZoom() ?? 5, 12));
        }
        toast("Centered on your location");
      },
      () => {
        toast("Location permission denied", {
          description: "Enable location access to center the map on you.",
        });
      },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  };

  const selectedPath =
    selectedRoute === "ai" && hasOrange ? aiPath : hasBlue ? standardPath : undefined;

  useEffect(() => {
    if (!optimizeRequestId) return;
    if (!source.trim() || !destination.trim()) return;

    let cancelled = false;
    onOptimizingChange(true);

    (async () => {
      try {
        const resp = await fetch(`${backendUrl.replace(/\/$/, "")}/api/route`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source,
            destination,
            isMonsoon: monsoon,
          }),
        });

        const data = (await resp.json()) as unknown;
        if (!resp.ok) {
          const msg =
            isRecord(data) && typeof data.error === "string" ? data.error : "Backend error";
          throw new Error(msg);
        }

        if (!isRecord(data)) throw new Error("Invalid backend response");
        const standard_path = Array.isArray(data.standard_path) ? data.standard_path : [];
        const safe_path = Array.isArray(data.safe_path) ? data.safe_path : [];
        const risk_factor = typeof data.risk_factor === "string" ? data.risk_factor : "";
        const alert_message = typeof data.alert_message === "string" ? data.alert_message : "";

        const std = standard_path.filter(isLatLng);
        const safe = safe_path.filter(isLatLng);

        if (std.length < 2) throw new Error("Backend returned an invalid standard_path");

        if (cancelled) return;
        onRouteData({
          standard_path: std,
          safe_path: monsoon ? safe : [],
          risk_factor,
          alert_message,
        });
        if (alert_message) toast(alert_message);
      } catch (e) {
        if (cancelled) return;
        toast("Routing failed", {
          description: e instanceof Error ? e.message : "Unable to reach backend.",
        });
      } finally {
        if (!cancelled) onOptimizingChange(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    optimizeRequestId,
    source,
    destination,
    monsoon,
    backendUrl,
    onOptimizingChange,
    onRouteData,
  ]);

  useEffect(() => {
    if (!dispatchToken) return;
    if (!selectedPath || selectedPath.length < 2) return;

    let idx = 0;
    setTruckPosition(selectedPath[0]!);

    const interval = window.setInterval(() => {
      idx++;
      if (idx >= selectedPath.length) {
        window.clearInterval(interval);
        return;
      }
      setTruckPosition(selectedPath[idx]!);
    }, 700);

    return () => {
      window.clearInterval(interval);
    };
  }, [dispatchToken, selectedPath]);

  return (
    <div className="card-soft p-5 flex-1 flex flex-col min-w-0">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-sm font-semibold">National Logistics Map</h2>
          <p className="text-xs text-muted-foreground">
            Live network across major Indian corridors
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <Legend dot="bg-primary" label="Hub" />
          {hasBlue && <Legend dot="bg-primary" label="Fastest (Blue)" />}
          {hasOrange && <Legend dot="bg-orange-500" label="Climate-Safe (Orange)" />}
          {monsoon && <Legend dot="bg-flood" label="Flood Zone" />}
        </div>
      </div>

      <div className="relative flex-1 rounded-lg border border-border bg-gradient-to-br from-muted/40 to-card overflow-hidden min-h-[480px]">
        {!isClient || !apiKey ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="card-elevated px-5 py-4 text-sm text-muted-foreground">
              {!isClient ? "Loading map…" : "Set VITE_GOOGLE_MAPS_API_KEY to enable Google Maps."}
            </div>
          </div>
        ) : (
          <APIProvider apiKey={apiKey} region="IN">
            <div className="absolute inset-0">
              <Map
                defaultCenter={INDIA_CENTER}
                defaultZoom={5}
                gestureHandling="greedy"
                disableDefaultUI={false}
                mapTypeId={mapTypeId as unknown as google.maps.MapTypeId}
                mapId={import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string | undefined}
                className="w-full h-full"
              >
                <TrafficLayerController enabled={trafficEnabled} />
                <MapAutoFit paths={[standardPath, aiPath].filter((p): p is LatLng[] => !!p)} />

                {CITIES.map((c) => {
                  const isEndpoint = !!(showRoute && (c.id === a?.id || c.id === b?.id));
                  return (
                    <AdvancedMarker key={c.id} position={{ lat: c.lat, lng: c.lng }} title={c.name}>
                      <Pin
                        background={isEndpoint ? "#3B82F6" : "#FFFFFF"}
                        borderColor={isEndpoint ? "#FFFFFF" : "#3B82F6"}
                        glyphColor={isEndpoint ? "#FFFFFF" : "#3B82F6"}
                        scale={isEndpoint ? 1.05 : 0.9}
                      />
                    </AdvancedMarker>
                  );
                })}

                {hasBlue && (
                  <>
                    <Polyline
                      path={standardPath}
                      strokeColor="#3B82F6"
                      strokeOpacity={selectedRoute === "ai" ? 0.15 : 0.22}
                      strokeWeight={selectedRoute === "astar" ? 14 : 12}
                      geodesic
                      clickable
                      onClick={() => onSelectRoute?.("astar")}
                    />
                    <Polyline
                      path={standardPath}
                      strokeColor="#3B82F6"
                      strokeOpacity={selectedRoute === "ai" ? 0.4 : 0.95}
                      strokeWeight={selectedRoute === "astar" ? 7 : 5}
                      geodesic
                      clickable
                      onClick={() => onSelectRoute?.("astar")}
                    />
                  </>
                )}

                {hasOrange && (
                  <>
                    <Polyline
                      path={aiPath}
                      strokeColor="#F97316"
                      strokeOpacity={selectedRoute === "astar" ? 0.16 : 0.22}
                      strokeWeight={selectedRoute === "ai" ? 14 : 12}
                      geodesic
                      clickable
                      onClick={() => onSelectRoute?.("ai")}
                    />
                    <Polyline
                      path={aiPath}
                      strokeColor="#F97316"
                      strokeOpacity={selectedRoute === "astar" ? 0.4 : 0.95}
                      strokeWeight={selectedRoute === "ai" ? 7 : 5}
                      geodesic
                      clickable
                      onClick={() => onSelectRoute?.("ai")}
                    />
                  </>
                )}

                {monsoon &&
                  FLOOD_ZONES.map((z) => (
                    <Polygon
                      key={z.id}
                      paths={makeCirclePolygon({ lat: z.lat, lng: z.lng }, z.radiusMeters)}
                      strokeColor="#7C3AED"
                      strokeOpacity={0.7}
                      strokeWeight={2}
                      fillColor="#A855F7"
                      fillOpacity={0.18}
                      clickable={false}
                    />
                  ))}

                {pin && (
                  <AdvancedMarker position={{ lat: pin.lat, lng: pin.lng }} title={pin.label}>
                    <Pin background="#3B82F6" borderColor="#FFFFFF" glyphColor="#FFFFFF" />
                  </AdvancedMarker>
                )}

                {truckPosition && (
                  <AdvancedMarker position={truckPosition} title="Truck">
                    <div className="rounded-full bg-white/90 border border-border shadow-lg p-2">
                      <Truck className="w-4 h-4 text-primary" />
                    </div>
                  </AdvancedMarker>
                )}

                <MapControl position={ControlPosition.TOP_RIGHT}>
                  <div className="mt-3 mr-3 flex flex-col gap-2">
                    <LayerSwitcher
                      mapTypeId={mapTypeId}
                      setMapTypeId={setMapTypeId}
                      trafficEnabled={trafficEnabled}
                      setTrafficEnabled={setTrafficEnabled}
                    />
                    <LocateMeButton onLocate={locateMe} />
                  </div>
                </MapControl>
              </Map>
            </div>
          </APIProvider>
        )}

        {monsoon && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-transparent" />
        )}

        {/* Stats overlay */}
        <div className="absolute bottom-3 left-3 flex gap-2">
          <Stat label="Active Trucks" value="1,284" />
          <Stat label="Routes" value="312" />
          <Stat label="On-Time" value="96.4%" />
        </div>
      </div>
    </div>
  );
}

function MapAutoFit({ paths }: { paths: LatLng[][] }) {
  const map = useMap();

  const key = useMemo(() => JSON.stringify(paths), [paths]);

  useEffect(() => {
    if (!map) return;
    if (paths.length === 0) return;

    const all = paths.flat().filter((p): p is LatLng => !!p);
    if (all.length < 2) return;

    const bounds = new google.maps.LatLngBounds();
    for (const p of all) bounds.extend(p);
    map.fitBounds(bounds, 60);
  }, [map, key, paths]);

  return null;
}

function LayerSwitcher({
  mapTypeId,
  setMapTypeId,
  trafficEnabled,
  setTrafficEnabled,
}: {
  mapTypeId: MapType;
  setMapTypeId: (v: MapType) => void;
  trafficEnabled: boolean;
  setTrafficEnabled: (v: boolean) => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-card/70 backdrop-blur-md shadow-lg px-3 py-2 w-[240px]">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2">
        <Layers className="w-4 h-4" />
        Layers
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setMapTypeId("roadmap")}
          className={`rounded-lg px-2 py-2 text-xs font-medium border transition ${
            mapTypeId === "roadmap"
              ? "bg-primary/10 text-primary border-primary/20"
              : "bg-card/60 text-foreground border-border hover:bg-muted/60"
          }`}
          title="Standard"
        >
          <MapIcon className="w-4 h-4 mx-auto mb-1" />
          Standard
        </button>
        <button
          type="button"
          onClick={() => setMapTypeId("satellite")}
          className={`rounded-lg px-2 py-2 text-xs font-medium border transition ${
            mapTypeId === "satellite"
              ? "bg-primary/10 text-primary border-primary/20"
              : "bg-card/60 text-foreground border-border hover:bg-muted/60"
          }`}
          title="Satellite"
        >
          <Satellite className="w-4 h-4 mx-auto mb-1" />
          Satellite
        </button>
        <button
          type="button"
          onClick={() => setMapTypeId("terrain")}
          className={`rounded-lg px-2 py-2 text-xs font-medium border transition ${
            mapTypeId === "terrain"
              ? "bg-primary/10 text-primary border-primary/20"
              : "bg-card/60 text-foreground border-border hover:bg-muted/60"
          }`}
          title="Terrain"
        >
          <Mountain className="w-4 h-4 mx-auto mb-1" />
          Terrain
        </button>
      </div>

      <div className="mt-2 pt-2 border-t border-border flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-foreground">
          <TrafficCone className="w-4 h-4 text-muted-foreground" />
          Live Traffic
        </div>
        <button
          type="button"
          onClick={() => setTrafficEnabled(!trafficEnabled)}
          className={`relative w-10 rounded-full transition shrink-0 ${
            trafficEnabled ? "bg-primary" : "bg-border"
          }`}
          style={{ height: "1.375rem" }}
          role="switch"
          aria-checked={trafficEnabled}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-[18px] h-[18px] rounded-full bg-white shadow transition-transform ${
              trafficEnabled ? "translate-x-[18px]" : ""
            }`}
          />
        </button>
      </div>
    </div>
  );
}

function LocateMeButton({ onLocate }: { onLocate: (map: google.maps.Map | null) => void }) {
  const map = useMap();
  return (
    <button
      type="button"
      onClick={() => onLocate(map)}
      className="rounded-xl border border-border bg-card/70 backdrop-blur-md shadow-lg px-3 py-2 flex items-center gap-2 text-sm text-foreground hover:bg-muted/60 transition"
    >
      <LocateFixed className="w-4 h-4 text-muted-foreground" />
      Locate Me
    </button>
  );
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-2 h-2 rounded-full ${dot}`} />
      <span>{label}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card/95 backdrop-blur border border-border rounded-md px-3 py-1.5">
      <div className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="text-sm font-semibold text-foreground">{value}</div>
    </div>
  );
}
