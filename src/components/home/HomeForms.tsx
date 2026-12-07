"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createRoom, joinRoom } from "@/app/actions/lobby";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { TextField } from "@/components/ui/TextField";
import { FormatPicker } from "@/components/lobby/FormatPicker";
import {
  NICKNAME_MAX_LENGTH,
  ROOM_CODE_LENGTH,
  type RoomFormat,
} from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import { useAnonymousSession } from "@/lib/hooks/useAnonymousSession";
import { fr } from "@/lib/i18n/fr";

/** Home page: pick a nickname, then create a room or join one with its code. */
export function HomeForms() {
  const router = useRouter();
  const session = useAnonymousSession();
  const { run, pending, error } = useAction();
  const [nickname, setNickname] = useState("");
  const [format, setFormat] = useState<RoomFormat>("single");
  const [code, setCode] = useState("");
  const ready = session.status === "ready" && !pending;

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    const result = await run(() => createRoom({ nickname, format }));
    if (result.ok) router.push(`/room/${result.data.code}`);
  }

  async function onJoin(event: FormEvent) {
    event.preventDefault();
    const result = await run(() => joinRoom({ code, nickname }));
    if (result.ok) router.push(`/room/${result.data.code}`);
  }

  return (
    <div className="flex w-full flex-col gap-5">
      {session.status === "error" && (
        <p role="alert" className="text-sm text-rose-300">
          {fr.common.signInFailed}
        </p>
      )}
      <TextField
        id="nickname"
        label={fr.home.nickname}
        placeholder={fr.home.nicknamePlaceholder}
        value={nickname}
        maxLength={NICKNAME_MAX_LENGTH}
        autoComplete="nickname"
        onChange={(e) => setNickname(e.target.value)}
      />
      <ErrorMessage code={error} />

      <Card>
        <form onSubmit={onCreate} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{fr.home.createTitle}</h2>
          <FormatPicker
            value={format}
            onChange={setFormat}
            name="create-format"
          />
          <Button type="submit" disabled={!ready}>
            {session.status === "loading"
              ? fr.common.signingIn
              : fr.home.create}
          </Button>
        </form>
      </Card>

      <Card>
        <form onSubmit={onJoin} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{fr.home.joinTitle}</h2>
          <TextField
            id="room-code"
            label={fr.home.code}
            placeholder={fr.home.codePlaceholder}
            value={code}
            maxLength={ROOM_CODE_LENGTH}
            autoCapitalize="characters"
            autoComplete="off"
            className="font-mono tracking-[0.4em] uppercase"
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={!ready || code.length !== ROOM_CODE_LENGTH}
          >
            {fr.home.join}
          </Button>
        </form>
      </Card>
    </div>
  );
}
