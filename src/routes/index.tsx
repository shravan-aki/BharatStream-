import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";
import { IndiaMap } from "@/components/dashboard/IndiaMap";
import { RouteForm } from "@/components/dashboard/RouteForm";
import { RiskCard } from "@/components/dashboard/RiskGauge";
import { EthicsBar } from "@/components/dashboard/EthicsBar";
import { BlockchainFeed } from "@/components/dashboard/BlockchainFeed";
import { RouteComparisonCard, type RouteChoice } from "@/components/dashboard/RouteComparisonCard";
import type { ActiveTab } from "@/components/dashboard/Sidebar";
import { CITIES } from "@/components/dashboard/RouteForm";

export const Route = createFileRoute("/")({
  component: Dashboard,
  head: () => ({
    meta: [
      { title: "BharatStream — AI Logistics Dashboard for India" },
      {
        name: "description",
        content:
          "Professional logistics command center for India: route optimization, monsoon risk simulation, equity audits, and blockchain-verified delivery tracking.",
      },
    ],
  }),
});

function Dashboard() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("map");
  const [source, setSource] = useState("Mumbai");
  const [destination, setDestination] = useState("Guwahati");
  const [monsoon, setMonsoon] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<RouteChoice>(null);
  const [standardPath, setStandardPath] = useState<Array<{ lat: number; lng: number }> | null>(
    null,
  );
  const [safePath, setSafePath] = useState<Array<{ lat: number; lng: number }> | null>(null);
  const [optimizeRequestId, setOptimizeRequestId] = useState(0);
  const [dispatchToken, setDispatchToken] = useState(0);
  const [isDispatching, setIsDispatching] = useState(false);
  const [backendUrl, setBackendUrl] = useState("http://localhost:5000");
  const [backendOnline, setBackendOnline] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [shipmentQuery, setShipmentQuery] = useState("");
  const [recentShipments, setRecentShipments] = useState<
    Array<{
      id: string;
      origin: string;
      destination: string;
      status: "Planned" | "Moving" | "Delivered";
    }>
  >([]);

  const findCity = (name: string) => {
    const n = name.trim().toLowerCase();
    return CITIES.find((c) => c.name.toLowerCase() === n);
  };

  const hasBlueRoute = !!(standardPath && standardPath.length >= 2);
  const hasOrangeRoute = !!(safePath && safePath.length >= 2);
  const optimized = hasBlueRoute || hasOrangeRoute;

  useEffect(() => {
    const stored = window.localStorage.getItem("bharatstream.backendUrl");
    if (stored) setBackendUrl(stored);
  }, []);

  useEffect(() => {
    const stored = window.localStorage.getItem("bharatstream.theme");
    if (stored === "dark" || stored === "light") setTheme(stored);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("bharatstream.theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem("bharatstream.backendUrl", backendUrl);
  }, [backendUrl]);

  useEffect(() => {
    let cancelled = false;
    const ping = async () => {
      try {
        const resp = await fetch(`${backendUrl.replace(/\/$/, "")}/api/health`, {
          method: "GET",
        });
        if (cancelled) return;
        setBackendOnline(resp.ok);
      } catch {
        if (cancelled) return;
        setBackendOnline(false);
      }
    };

    ping();
    const t = window.setInterval(ping, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(t);
    };
  }, [backendUrl]);

  const handleRouteData = useCallback(
    (payload: {
      standard_path: { lat: number; lng: number }[];
      safe_path: { lat: number; lng: number }[];
      risk_factor: string;
      alert_message: string;
    }) => {
      setStandardPath(payload.standard_path);
      setSafePath(payload.safe_path.length ? payload.safe_path : null);
      setSelectedRoute(payload.safe_path.length ? "ai" : "astar");
    },
    [],
  );

  const analytics = useMemo(() => {
    const routesOptimized = optimized ? 1 : 0;
    const totalDistanceKm = hasBlueRoute ? 1900 : 0;
    const fuelSaved = monsoon ? 0.8 : 1.4;
    const riskTrend = monsoon ? "High Risk" : "Low Risk";
    return { routesOptimized, totalDistanceKm, fuelSaved, riskTrend };
  }, [optimized, hasBlueRoute, monsoon]);

  const filteredShipments = useMemo(() => {
    const q = shipmentQuery.trim().toLowerCase();
    if (!q) return recentShipments;
    return recentShipments.filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.origin.toLowerCase().includes(q) ||
        s.destination.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q),
    );
  }, [recentShipments, shipmentQuery]);

  return (
    <div className="min-h-screen w-full p-4 flex gap-4 bg-background">
      <Sidebar activeTab={activeTab} onChange={setActiveTab} />

      <div className="flex-1 flex flex-col gap-4 min-w-0">
        <TopBar backendOnline={backendOnline} />

        {isOptimizing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/40 backdrop-blur-md">
            <div className="card-elevated px-6 py-5 text-sm text-foreground">
              AI is analyzing monsoon patterns...
            </div>
          </div>
        )}

        {(() => {
          switch (activeTab) {
            case "map":
              return (
                <div className="flex gap-4 flex-1 min-h-0">
                  <RouteForm
                    source={source}
                    destination={destination}
                    setSource={setSource}
                    setDestination={setDestination}
                    monsoon={monsoon}
                    setMonsoon={setMonsoon}
                    optimized={optimized}
                    isOptimizing={isOptimizing}
                    onOptimize={async () => {
                      const a = findCity(source);
                      const b = findCity(destination);
                      if (!a || !b) {
                        toast("Pick a valid city pair", {
                          description: "Select Source and Destination from the provided city list.",
                        });
                        return;
                      }
                      if (!backendOnline) {
                        toast("Backend offline", {
                          description: `Cannot reach ${backendUrl}. Start npm run dev:server.`,
                        });
                        return;
                      }
                      setStandardPath(null);
                      setSafePath(null);
                      setSelectedRoute(null);
                      setOptimizeRequestId((v) => v + 1);
                    }}
                  />

                  <IndiaMap
                    source={source}
                    destination={destination}
                    monsoon={monsoon}
                    standardPath={standardPath ?? undefined}
                    aiPath={safePath ?? undefined}
                    selectedRoute={selectedRoute}
                    onSelectRoute={setSelectedRoute}
                    dispatchToken={dispatchToken}
                    backendUrl={backendUrl}
                    optimizeRequestId={optimizeRequestId}
                    onOptimizingChange={setIsOptimizing}
                    onRouteData={handleRouteData}
                  />

                  <div className="w-80 flex flex-col gap-4 min-h-0 shrink-0">
                    <RouteComparisonCard
                      selected={selectedRoute}
                      onSelect={setSelectedRoute}
                      isOptimizing={isOptimizing}
                      hasBlueRoute={hasBlueRoute}
                      hasOrangeRoute={hasOrangeRoute}
                      isDispatching={isDispatching}
                      onStartDispatch={() => {
                        if (!selectedRoute) return;
                        const selectedPath = selectedRoute === "ai" ? safePath : standardPath;
                        if (!selectedPath || selectedPath.length < 2) return;

                        const id = `BS-${Date.now().toString(36).toUpperCase()}`;
                        setRecentShipments((prev) => [
                          { id, origin: source, destination, status: "Moving" },
                          ...prev,
                        ]);

                        setDispatchToken((v) => v + 1);
                        setIsDispatching(true);
                        toast("Dispatch started", {
                          description:
                            selectedRoute === "ai"
                              ? "Truck moving on the safe route."
                              : "Truck moving on the fastest route.",
                        });

                        window.setTimeout(
                          () => {
                            setIsDispatching(false);
                            setRecentShipments((prev) =>
                              prev.map((s) => (s.id === id ? { ...s, status: "Delivered" } : s)),
                            );
                          },
                          selectedPath.length * 700 + 700,
                        );
                      }}
                    />
                    <RiskCard monsoon={monsoon} />
                    <EthicsBar />
                    <BlockchainFeed />
                  </div>
                </div>
              );
            case "shipments":
              return (
                <div className="card-soft p-5 flex-1 min-h-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-foreground">Active Shipments</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Recent dispatches from the routing engine
                      </div>
                    </div>
                    <input
                      value={shipmentQuery}
                      onChange={(e) => setShipmentQuery(e.target.value)}
                      placeholder="Search by ID, city, status…"
                      className="w-72 bg-muted/60 border border-border rounded-lg px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary/40 focus:bg-card transition"
                    />
                  </div>

                  <div className="mt-4 overflow-auto rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/40 text-xs text-muted-foreground">
                        <tr>
                          <th className="text-left font-medium px-3 py-2">Shipment ID</th>
                          <th className="text-left font-medium px-3 py-2">Origin</th>
                          <th className="text-left font-medium px-3 py-2">Destination</th>
                          <th className="text-left font-medium px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredShipments.length === 0 ? (
                          <tr>
                            <td className="px-3 py-6 text-center text-muted-foreground" colSpan={4}>
                              No shipments yet. Start a dispatch from the Map tab.
                            </td>
                          </tr>
                        ) : (
                          filteredShipments.map((s) => (
                            <tr key={s.id} className="border-t border-border">
                              <td className="px-3 py-2 font-medium tabular-nums">{s.id}</td>
                              <td className="px-3 py-2">{s.origin}</td>
                              <td className="px-3 py-2">{s.destination}</td>
                              <td className="px-3 py-2">
                                <span
                                  className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                    s.status === "Delivered"
                                      ? "bg-success-soft text-success"
                                      : s.status === "Moving"
                                        ? "bg-primary/10 text-primary"
                                        : "bg-muted text-muted-foreground"
                                  }`}
                                >
                                  {s.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            case "analytics":
              return (
                <div className="flex-1 flex flex-col gap-4 min-h-0">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="card-soft p-5">
                      <div className="text-xs text-muted-foreground">Total Distance</div>
                      <div className="mt-2 text-3xl font-bold tabular-nums">
                        {analytics.totalDistanceKm.toLocaleString()} km
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        Filtered by current route selection
                      </div>
                    </div>
                    <div className="card-soft p-5">
                      <div className="text-xs text-muted-foreground">Fuel Saved</div>
                      <div className="mt-2 text-3xl font-bold tabular-nums">
                        {analytics.fuelSaved}%
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        Estimated efficiency gain
                      </div>
                    </div>
                    <div className="card-soft p-5">
                      <div className="text-xs text-muted-foreground">Routes Optimized</div>
                      <div className="mt-2 text-3xl font-bold tabular-nums">
                        {analytics.routesOptimized}
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        Based on backend AI output
                      </div>
                    </div>
                  </div>

                  <div className="card-soft p-5">
                    <div className="text-sm font-semibold text-foreground">Risk Trends</div>
                    <div className="mt-2 text-xs text-muted-foreground">
                      Current mode: {monsoon ? "Monsoon Simulation ON" : "Normal"}
                    </div>
                    <div
                      className={`mt-4 rounded-lg border p-4 ${
                        monsoon
                          ? "border-danger/20 bg-danger/5"
                          : "border-success/20 bg-success-soft/40"
                      }`}
                    >
                      <div className="text-xs font-medium text-foreground">Status</div>
                      <div
                        className={`mt-1 text-sm font-semibold ${monsoon ? "text-danger" : "text-success"}`}
                      >
                        {analytics.riskTrend}
                      </div>
                      {monsoon && (
                        <div className="mt-2 text-xs text-muted-foreground">
                          High risk warnings active: coastal + low-lying basins flagged.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            case "safety":
              return (
                <div className="card-soft p-5 flex-1 min-h-0">
                  <div className="text-sm font-semibold text-foreground">
                    Monsoon / Weather Center
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    Live safety posture derived from simulation state
                  </div>

                  <div className="mt-4 grid gap-3">
                    <div className="rounded-lg border border-border bg-card/70 p-4">
                      <div className="text-xs font-medium text-foreground">Monsoon Mode</div>
                      <div className="mt-1 text-sm font-semibold">{monsoon ? "ON" : "OFF"}</div>
                    </div>
                    <div className="rounded-lg border border-border bg-card/70 p-4">
                      <div className="text-xs font-medium text-foreground">Advisory</div>
                      <div className="mt-1 text-sm text-muted-foreground">
                        {monsoon
                          ? "Avoid North Bihar and coastal Konkan corridors. Prefer inland waypoints."
                          : "No active flood advisories in simulation."}
                      </div>
                    </div>
                  </div>
                </div>
              );
            case "settings":
              return (
                <div className="card-soft p-5 flex-1 min-h-0">
                  <div className="text-sm font-semibold text-foreground">Settings</div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    Backend connection and dashboard preferences
                  </div>

                  <div className="mt-4 grid gap-4 max-w-xl">
                    <div className="rounded-lg border border-border bg-card/70 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-medium text-foreground">Theme</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            Switch between light and dark UI
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
                          role="switch"
                          aria-checked={theme === "dark"}
                          className={`relative w-10 rounded-full transition shrink-0 ${
                            theme === "dark" ? "bg-primary" : "bg-border"
                          }`}
                          style={{ height: "1.375rem" }}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 w-[18px] h-[18px] rounded-full bg-white shadow transition-transform ${
                              theme === "dark" ? "translate-x-[18px]" : ""
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
                        Backend URL
                      </label>
                      <input
                        value={backendUrl}
                        onChange={(e) => setBackendUrl(e.target.value)}
                        placeholder="http://localhost:5000"
                        className="mt-1 w-full bg-card border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary/40 transition"
                      />
                      <div className="mt-2 text-xs text-muted-foreground">
                        Status: {backendOnline ? "Connected" : "Offline"}
                      </div>
                    </div>

                    <div className="rounded-lg border border-border bg-card/70 p-4">
                      <div className="text-xs font-medium text-foreground">API Keys</div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        Keys are loaded from your local env files. For the backend, set
                        GEMINI_API_KEY in .env.local.
                      </div>
                    </div>
                  </div>
                </div>
              );
            default:
              return null;
          }
        })()}
      </div>
    </div>
  );
}
