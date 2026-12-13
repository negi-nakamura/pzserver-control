"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ServerAction, ServerStatus } from "@/lib/schemas";

class SessionExpiredError extends Error {}

async function request<T>(path: string, body?: object): Promise<T> {
  const response = await fetch("/api/server/" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(body === undefined ? 15000 : 170000),
  });
  const result = await response.json();
  if (response.status === 401) throw new SessionExpiredError(result.error);
  if (!response.ok) throw new Error(result.error || "Request failed. Try again.");
  return result.data;
}

export function useServer() {
  const router = useRouter();
  const status = useQuery({
    queryKey: ["server"],
    queryFn: () => request<ServerStatus>("status"),
    staleTime: Infinity,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retry: false,
  });
  const action = useMutation({
    mutationFn: ({ action, command }: { action: ServerAction; command?: string }) =>
      request<{ message?: string; graceful?: boolean }>(action, command ? { command } : {}),
    onSuccess: (data, variables) => {
      if (data.graceful === false) toast.warning(data.message);
      else toast.success(data.message || (variables.action === "command" ? "Command sent. Check the logs for output." : "Request completed."));
    },
    onError: (error) => {
      if (error instanceof SessionExpiredError) router.replace("/login");
      else toast.error(error.message);
    },
  });

  useEffect(() => {
    if (status.error instanceof SessionExpiredError) router.replace("/login");
  }, [status.error, router]);

  return { status, action };
}