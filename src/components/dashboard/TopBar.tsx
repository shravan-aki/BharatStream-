import { Search, Bell, HelpCircle } from "lucide-react";
import { AnimatedLogo } from "@/components/AnimatedLogo";

export function TopBar({ backendOnline }: { backendOnline: boolean }) {
  return (
    <header className="card-soft px-5 py-3 flex items-center gap-4">
      <div className="w-12 h-12 rounded-lg bg-primary overflow-hidden shrink-0">
        <AnimatedLogo className="w-full h-full" />
      </div>
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-foreground">
          Bharat<span className="text-primary">Stream</span>
        </h1>
        <p className="text-[11px] text-muted-foreground">
          AI-Powered Logistics & Crisis Response · India
        </p>
      </div>

      <div className="h-8 w-px bg-border mx-2" />

      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          placeholder="Search routes, vehicles, shipments..."
          className="w-full bg-muted/60 border border-border rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary/40 focus:bg-card transition"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <div
          className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
            backendOnline ? "bg-success-soft text-success" : "bg-danger/10 text-danger"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              backendOnline ? "bg-success animate-pulse-soft" : "bg-danger"
            }`}
          />
          {backendOnline ? "Operational" : "Offline"}
        </div>
        <button className="w-9 h-9 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground transition">
          <HelpCircle className="w-4 h-4" />
        </button>
        <button className="relative w-9 h-9 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground transition">
          <Bell className="w-4 h-4" />
          <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-primary" />
        </button>
        <div className="flex items-center gap-2 pl-3 ml-1 border-l border-border">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-success flex items-center justify-center text-xs font-semibold text-white">
            RS
          </div>
          <div className="hidden md:block">
            <div className="text-xs font-medium">R. Singh</div>
            <div className="text-[10px] text-muted-foreground">Operations Lead</div>
          </div>
        </div>
      </div>
    </header>
  );
}
