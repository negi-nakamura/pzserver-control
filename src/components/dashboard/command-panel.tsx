"use client";

import { useState, type FormEvent } from "react";
import { IconDeviceFloppy as Save, IconUsers as Users, IconSend as Send } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CommandPanel({ disabled, onCommand }: { disabled: boolean; onCommand: (command: string) => void }) {
  const [message, setMessage] = useState("");

  function broadcast(event: FormEvent) {
    event.preventDefault();
    const text = message.trim();
    setMessage("");
    if (!text) return;
    onCommand('servermsg "' + text + '"');
  }

  return (
    <section className="border-t pt-6" aria-labelledby="commands-title">
      <h2 id="commands-title" className="mb-4 text-sm font-semibold">Commands</h2>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" className="h-11" disabled={disabled} onClick={() => onCommand("save")}><Save />Save world</Button>
        <Button variant="secondary" className="h-11" disabled={disabled} onClick={() => onCommand("players")}><Users />Players</Button>
      </div>
      <form onSubmit={broadcast} className="mt-6 space-y-3">
        <Label htmlFor="broadcast">Broadcast message</Label>
        <Input id="broadcast" className="h-11 text-base!" placeholder="Message to all players" value={message}
          onChange={(event) => setMessage(event.target.value)} disabled={disabled} maxLength={400} />
        <Button type="submit" variant="outline" className="h-11 w-full" disabled={disabled || !message.trim()}>
          <Send />Send message
        </Button>
      </form>
    </section>
  );
}
