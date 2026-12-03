"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function AutoRefresh({ intervalSeconds = 30 }: { intervalSeconds?: number }) {
  const router = useRouter();
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);

  function refresh() {
    setSpinning(true);
    router.refresh();
    setUpdatedAt(
      new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    );
    setTimeout(() => setSpinning(false), 800);
  }

  useEffect(() => {
    const id = setInterval(() => {
      router.refresh();
      setUpdatedAt(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    }, intervalSeconds * 1000);
    return () => clearInterval(id);
  }, [router, intervalSeconds]);

  return (
    <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-2 text-xs font-medium text-muted-foreground">
      <span className="relative flex size-2" aria-hidden="true">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#0e9f6e] opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-[#0e9f6e]" />
      </span>
      <span className="whitespace-nowrap">
        Live{updatedAt ? ` · ${updatedAt}` : ""}
      </span>
      <button
        type="button"
        onClick={refresh}
        aria-label="Muat ulang ringkasan"
        className="grid size-5 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <RefreshCw className={`size-3 ${spinning ? "animate-spin" : ""}`} aria-hidden="true" />
      </button>
    </div>
  );
}
