import type { ServerStatus } from "@/lib/schemas";

function memory(bytes: number) {
  const gib = bytes / 1024 ** 3;
  return gib >= 1 ? gib.toFixed(2) + " GiB" : (bytes / 1024 ** 2).toFixed(1) + " MiB";
}

function uptime(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  if (seconds < 60) return seconds + "s";
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours ? hours + "h " + minutes % 60 + "m" : minutes + "m";
}

export function ProcessStats({ resources, stale }: {
  resources: ServerStatus["resources"];
  stale: boolean;
}) {
  return (
    <section aria-labelledby="resources-title" className="border-t pt-6">
      <h2 id="resources-title" className="mb-4 text-sm font-semibold">
        Process{stale && <span className="ml-2 font-normal text-muted-foreground">· Stale</span>}
      </h2>
      <dl className="space-y-3 text-sm tabular-nums">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground" title="Resident memory used by the game process, not Java heap or container memory">Memory (RSS)</dt>
          <dd>{resources ? memory(resources.memoryBytes) : "—"}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground" title="100% equals one CPU core; multi-core usage can exceed 100%">CPU</dt>
          <dd>{resources ? resources.cpuPercent.toFixed(1) + "%" : "—"}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Uptime</dt>
          <dd>{resources ? uptime(resources.uptimeMs) : "—"}</dd>
        </div>
      </dl>
    </section>
  );
}
