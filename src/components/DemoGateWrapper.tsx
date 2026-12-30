import { useEffect, useState, type ReactNode } from "react";
import { checkDemoAccess } from "../lib/demoGate";

export function DemoGateWrapper({ children }: { children: ReactNode }) {
  const [demoState, setDemoState] = useState<"checking" | "allowed" | "expired">("checking");

  useEffect(() => {
    let active = true;
    checkDemoAccess().then((res) => {
      if (!active) return;
      setDemoState(res.allowed ? "allowed" : "expired");
    });
    return () => {
      active = false;
    };
  }, []);

  if (demoState === "checking") {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-100 p-6">
        <p className="text-sm text-neutral-300">Checking demo access...</p>
      </main>
    );
  }

  if (demoState === "expired") {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-100 p-6 text-center">
        <div className="max-w-md space-y-3 border border-amber-500/30 rounded-2xl p-6 bg-neutral-900">
          <h1 className="text-xl font-semibold text-amber-400">Demo Access Expired</h1>
          <p className="text-sm text-neutral-300">
            ഈ ട്രയൽ ലിങ്കിന്റെ കാലാവധി അവസാനിച്ചു. പുതിയ ആക്സസ്സിനായി STARTECH-നെ ബന്ധപ്പെടുക.
          </p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
