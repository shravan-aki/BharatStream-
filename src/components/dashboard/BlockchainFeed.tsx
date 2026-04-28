import { CheckCircle2, Link2 } from "lucide-react";

const feed = [
  { id: "TX-9821", route: "Mumbai → Pune", time: "2m ago", weight: "12.4t" },
  { id: "TX-9820", route: "Delhi → Jaipur", time: "5m ago", weight: "8.1t" },
  { id: "TX-9819", route: "Kolkata → Guwahati", time: "11m ago", weight: "15.6t" },
  { id: "TX-9818", route: "Chennai → Bangalore", time: "14m ago", weight: "6.3t" },
  { id: "TX-9817", route: "Hyderabad → Vijayawada", time: "20m ago", weight: "9.0t" },
];

export function BlockchainFeed() {
  return (
    <div className="card-soft p-5 flex flex-col min-h-0 flex-1">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Integrity Feed</h3>
        <Link2 className="w-4 h-4 text-muted-foreground" />
      </div>
      <p className="text-xs text-muted-foreground mt-1">Recent blockchain-verified deliveries</p>
      <ul className="mt-3 space-y-2 overflow-y-auto pr-1 -mr-1">
        {feed.map((f) => (
          <li
            key={f.id}
            className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-muted/60 transition"
          >
            <div className="w-7 h-7 rounded-full bg-success-soft flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-success" strokeWidth={2.5} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground truncate">{f.route}</span>
                <span className="text-[10px] text-muted-foreground shrink-0">{f.time}</span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] font-mono text-muted-foreground">{f.id}</span>
                <span className="text-[10px] text-muted-foreground">·</span>
                <span className="text-[10px] text-muted-foreground">{f.weight}</span>
                <span className="ml-auto text-[10px] font-medium text-success flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-success" />
                  Verified
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
