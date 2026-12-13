"use client";

import { useState } from "react";
import { IconPlayerPlay as Play, IconPlayerStop as Square, IconRefresh as RotateCw, IconLoader2 as LoaderCircle } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog";
import type { ServerAction } from "@/lib/schemas";

export function ServerControls({ state, busy, pending, onAction }: {
  state: string; busy: boolean; pending?: ServerAction;
  onAction: (action: "run" | "stop" | "restart") => void;
}) {
  const [confirm, setConfirm] = useState<"stop" | "restart" | null>(null);
  return (
    <section aria-labelledby="controls-title">
      <h2 id="controls-title" className="mb-4 text-sm font-semibold">Controls</h2>
      <div className="space-y-3">
        <Button className="h-12 w-full" disabled={busy || state !== "stopped"} onClick={() => onAction("run")}>
          {pending === "run" ? <LoaderCircle className="animate-spin" /> : <Play />}Run server
        </Button>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-12" disabled={busy || !["running", "starting"].includes(state)} onClick={() => setConfirm("stop")}>
            {pending === "stop" ? <LoaderCircle className="animate-spin" /> : <Square />}Stop
          </Button>
          <Button variant="outline" className="h-12" disabled={busy || state !== "running"} onClick={() => setConfirm("restart")}>
            {pending === "restart" ? <LoaderCircle className="animate-spin" /> : <RotateCw />}Restart
          </Button>
        </div>
      </div>
      <AlertDialog open={confirm !== null} onOpenChange={(open) => { if (!open) setConfirm(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm === "stop" ? "Stop the server?" : "Restart the server?"}</AlertDialogTitle>
            <AlertDialogDescription>The world will be saved. Connected players will be disconnected.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction className="min-h-11" onClick={() => { if (confirm) onAction(confirm); setConfirm(null); }}>
              {confirm === "stop" ? "Save and stop" : "Save and restart"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
