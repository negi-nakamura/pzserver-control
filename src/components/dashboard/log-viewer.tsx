"use client";

import { useEffect, useRef, useState } from "react";
import { IconArrowDown as ArrowDown, IconPlayerPause as Pause, IconPlayerPlay as Play } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function LogViewer({ logs, loading, connected, stale = false }: {
  logs: string[]; loading: boolean; connected: boolean; stale?: boolean;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [following, setFollowing] = useState(true);

  useEffect(() => {
    if (following && viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight;
  }, [logs, following]);

  return (
    <section className="min-w-0 overflow-hidden border bg-card" aria-labelledby="logs-title">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
        <h2 id="logs-title" className="text-sm font-semibold">Logs{stale && <span className="ml-2 font-normal text-muted-foreground">· Stale</span>}</h2>
        <Button variant="ghost" className="h-11 px-2 text-xs" onClick={() => setFollowing(!following)}>
          {following ? <Pause /> : <Play />}{following ? "Pause scroll" : "Follow logs"}
        </Button>
      </div>
      <div ref={viewport} tabIndex={0} aria-label="Recent server log output"
        onScroll={() => { const el = viewport.current; if (el && el.scrollHeight - el.scrollTop - el.clientHeight > 40) setFollowing(false); }}
        className="h-80 overflow-auto bg-background p-4 outline-offset-[-3px] sm:h-[480px]">
        {loading ? <div className="space-y-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-4 w-3/4" />)}</div> :
          logs.length ? <pre className="w-max min-w-full font-mono text-xs leading-6 text-muted-foreground">
            {logs.map((line, index) => <div key={index} className={/\[stderr\]|ERROR|Exception/.test(line) ? "text-red-300" : line.startsWith("[agent]") ? "text-blue-300" : ""}>{line}</div>)}
          </pre> : <div className="flex min-h-full items-center justify-center text-sm text-muted-foreground">
            {connected ? "No logs" : "Agent offline"}
          </div>}
      </div>
      <div className="flex min-h-12 items-center justify-between gap-2 border-t px-4 text-xs text-muted-foreground">
        <span>{logs.length} lines</span>
        <Button variant="ghost" className="h-11 px-2 text-xs" onClick={() => {
          setFollowing(true);
          if (viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight;
        }}><ArrowDown />Latest</Button>
      </div>
    </section>
  );
}
