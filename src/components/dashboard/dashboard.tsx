"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { IconRefresh as RefreshCw } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useServer } from "@/hooks/use-server";
import { ServerControls } from "./server-controls";
import { CommandPanel } from "./command-panel";
import { LogViewer } from "./log-viewer";
import { ProcessStats } from "./process-stats";
import { toast } from "sonner";

export function Dashboard({ serverName }: { serverName: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { status, action } = useServer();
  const [signingOut, setSigningOut] = useState(false);
  const data = status.data;
  const connected = !status.isError && !!data;
  const state = connected ? data.state : "offline";
  const busy = action.isPending || !!data?.busy || !!data?.shuttingDown;
  const transitional = state === "starting" || state === "stopping";
  const containerState = data?.aci?.state.toLowerCase() ?? "unknown";
  const containerColor = containerState === "running" ? "status-running"
    : containerState === "failed" ? "status-offline"
    : ["stopped", "succeeded"].includes(containerState) ? "status-stopped" : "status-starting";
  const stateColor = state === "running" ? "status-running" : transitional ? "status-starting" : state === "offline" ? "status-offline" : "status-stopped";

  async function signOut() {
    setSigningOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not log out. Try again.");
      queryClient.clear();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not log out.");
      setSigningOut(false);
    }
  }

  return (
    <main className="mx-auto min-h-svh max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <div className="flex min-w-0 flex-col items-start gap-2 min-[420px]:flex-row min-[420px]:flex-wrap min-[420px]:items-center min-[420px]:gap-3">
          <h1 className="break-all text-2xl font-semibold">{serverName}</h1>
          {status.isPending ? <Skeleton className="h-7 w-20" /> :
            <Badge className={stateColor + " px-2 py-1 capitalize"} variant="outline">{state}</Badge>}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" className="h-11" disabled={status.isFetching} onClick={() => void status.refetch()}>
            <RefreshCw className={status.isFetching ? "animate-spin" : ""} />Refresh
          </Button>
          <Button variant="ghost" className="h-11" disabled={signingOut} onClick={signOut}>Logout</Button>
        </div>
      </header>

      {status.isError && <div role="alert" className="mb-6 border bg-card px-4 py-3 text-sm leading-6">
        {status.error.message}
      </div>}

      {data?.aci && <div className="mb-6 border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Container</span>
            <Badge variant="outline" className={containerColor}>{containerState}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Agent</span>
            <Badge variant="outline" className={data.agentReachable ? stateColor : "status-offline"}>
              {data.agentReachable ? data.state : "unreachable"}
            </Badge>
          </div>
        </div>
        {data.lastError && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{data.lastError}</p>}
      </div>}

      <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="min-w-0 space-y-8">
          <ServerControls state={state} busy={busy || !connected}
            pending={action.isPending ? action.variables?.action : undefined}
            onAction={(next) => action.mutate({ action: next })} />
          <ProcessStats resources={data?.resources ?? null} stale={status.isError && !!data?.resources} />
          {data?.aci?.fqdn && <section className="min-w-0 border-t pt-6" aria-labelledby="server-address-title">
            <h2 id="server-address-title" className="mb-3 text-sm font-semibold">Server address</h2>
            <p className="break-all font-mono text-xs leading-relaxed text-muted-foreground">{data.aci.fqdn}</p>
          </section>}
          <CommandPanel disabled={!connected || state !== "running" || busy}
            onCommand={(command) => action.mutate({ action: "command", command })} />
        </div>
        <LogViewer logs={data?.logs ?? []} loading={status.isPending} connected={connected && data?.agentReachable !== false} stale={status.isError && !!data} />
      </div>
    </main>
  );
}
