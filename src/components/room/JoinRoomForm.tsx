"use client";

import { useState, type FormEvent } from "react";
import { joinRoom } from "@/app/actions/lobby";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { TextField } from "@/components/ui/TextField";
import { NICKNAME_MAX_LENGTH } from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import { fr } from "@/lib/i18n/fr";

/** Shown on a room link to someone who is not in the room yet. */
export function JoinRoomForm({
  code,
  onJoined,
}: {
  code: string;
  onJoined: () => Promise<void>;
}) {
  const { run, pending, error } = useAction();
  const [nickname, setNickname] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = await run(() => joinRoom({ code, nickname }));
    if (result.ok) await onJoined();
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <h1 className="text-xl font-semibold">{fr.room.joinThisRoom(code)}</h1>
        <TextField
          id="join-nickname"
          label={fr.home.nickname}
          placeholder={fr.home.nicknamePlaceholder}
          value={nickname}
          maxLength={NICKNAME_MAX_LENGTH}
          autoComplete="nickname"
          onChange={(e) => setNickname(e.target.value)}
        />
        <ErrorMessage code={error} />
        <Button type="submit" disabled={pending}>
          {fr.home.join}
        </Button>
      </form>
    </Card>
  );
}
