import { MapPin, Navigation, Zap, CloudRain, ArrowRight, Loader2 } from "lucide-react";

export type City = {
  id: string;
  name: string;
  x: number;
  y: number;
  lat: number;
  lng: number;
};

export const CITIES: City[] = [
  { id: "del", name: "Delhi", x: 42, y: 26, lat: 28.6139, lng: 77.209 },
  { id: "mum", name: "Mumbai", x: 30, y: 58, lat: 19.076, lng: 72.8777 },
  { id: "blr", name: "Bangalore", x: 42, y: 78, lat: 12.9716, lng: 77.5946 },
  { id: "che", name: "Chennai", x: 50, y: 80, lat: 13.0827, lng: 80.2707 },
  { id: "kol", name: "Kolkata", x: 66, y: 46, lat: 22.5726, lng: 88.3639 },
  { id: "hyd", name: "Hyderabad", x: 44, y: 65, lat: 17.385, lng: 78.4867 },
  { id: "ahm", name: "Ahmedabad", x: 28, y: 46, lat: 23.0225, lng: 72.5714 },
  { id: "guw", name: "Guwahati", x: 76, y: 38, lat: 26.1445, lng: 91.7362 },
  { id: "jai", name: "Jaipur", x: 36, y: 36, lat: 26.9124, lng: 75.7873 },
  { id: "luc", name: "Lucknow", x: 50, y: 36, lat: 26.8467, lng: 80.9462 },
];

export function RouteForm({
  source,
  destination,
  setSource,
  setDestination,
  monsoon,
  setMonsoon,
  onOptimize,
  optimized,
  isOptimizing,
}: {
  source: string;
  destination: string;
  setSource: (v: string) => void;
  setDestination: (v: string) => void;
  monsoon: boolean;
  setMonsoon: (v: boolean) => void;
  onOptimize: () => void | Promise<void>;
  optimized: boolean;
  isOptimizing?: boolean;
}) {
  return (
    <div className="card-soft p-5 w-80 flex flex-col gap-5 shrink-0">
      <div>
        <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Navigation className="w-4 h-4 text-primary" />
          Plan Route
        </h2>
        <p className="text-xs text-muted-foreground mt-1">Optimize logistics paths across India</p>
      </div>

      <div className="space-y-3">
        <Field
          label="Source"
          icon={<span className="w-2 h-2 rounded-full bg-primary" />}
          value={source}
          onChange={setSource}
          options={CITIES.map((c) => c.name)}
        />
        <div className="flex justify-center -my-1">
          <div className="w-px h-4 bg-border" />
        </div>
        <Field
          label="Destination"
          icon={<MapPin className="w-3 h-3 text-success" />}
          value={destination}
          onChange={setDestination}
          options={CITIES.map((c) => c.name)}
        />
      </div>

      <div className="rounded-lg border border-border p-3 bg-muted/40">
        <div className="flex items-start justify-between gap-3">
          <div className="flex gap-2.5">
            <div className="w-8 h-8 rounded-md bg-card border border-border flex items-center justify-center shrink-0">
              <CloudRain className="w-4 h-4 text-flood" />
            </div>
            <div>
              <div className="text-sm font-medium">Simulate Monsoon</div>
              <div className="text-[11px] text-muted-foreground">Highlight flood-prone zones</div>
            </div>
          </div>
          <button
            onClick={() => setMonsoon(!monsoon)}
            role="switch"
            aria-checked={monsoon}
            className={`relative w-10 h-5.5 rounded-full transition shrink-0 ${
              monsoon ? "bg-primary" : "bg-border"
            }`}
            style={{ height: "1.375rem" }}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-[18px] h-[18px] rounded-full bg-white shadow transition-transform ${
                monsoon ? "translate-x-[18px]" : ""
              }`}
            />
          </button>
        </div>
      </div>

      <button
        onClick={onOptimize}
        disabled={isOptimizing}
        className="w-full bg-primary hover:bg-action-hover disabled:opacity-60 disabled:cursor-not-allowed text-primary-foreground rounded-lg py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition shadow-sm"
      >
        {isOptimizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
        {isOptimizing ? "Optimizing…" : "Optimize Route"}
        <ArrowRight className="w-4 h-4" />
      </button>

      {optimized && (
        <div className="rounded-lg bg-success-soft/50 border border-success/20 p-3 animate-fade-up">
          <div className="text-xs font-medium text-success">✓ Route optimized</div>
          <div className="text-[11px] text-muted-foreground mt-1">
            {monsoon
              ? "Rerouted around flood zones via Western Corridor"
              : "Direct path via national freight corridor"}
          </div>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  icon,
  value,
  onChange,
  options,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
        {label}
      </label>
      <div className="relative mt-1">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center w-3">
          {icon}
        </div>
        <input
          list={`opts-${label}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Enter ${label.toLowerCase()} city`}
          className="w-full bg-card border border-border rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary/40 transition"
        />
        <datalist id={`opts-${label}`}>
          {options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      </div>
    </div>
  );
}
