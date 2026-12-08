"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { leaveRoom } from "@/app/actions/lobby";
import { Button } from "@/components/ui/Button";
import { LogoMark } from "@/components/ui/Logo";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { useAction } from "@/lib/hooks/useAction";
import type { RoomRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";
import { phaseLabel } from "@/lib/room";

/** Room code, share link and "leave" button. */
export function RoomHeader({
  room,
  onLeaving,
}: {
  room: RoomRow;
  /** Called with true before leaving (and false if it failed), so the page does not flash "kicked". */
  onLeaving: (leaving: boolean) => void;
}) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function leave() {
    if (!window.confirm(fr.room.leaveConfirm)) return;
    onLeaving(true);
    const result = await run(() => leaveRoom(room.code));
    if (result.ok) router.push("/");
    else onLeaving(false);
  }

  return (
    <header className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label={fr.common.backHome}
            className="focus-visible:outline-rift-400 rounded-lg focus-visible:outline-2"
          >
            <LogoMark className="size-9" />
          </Link>
          <div className="flex flex-col">
            <h1 className="text-xl font-bold sm:text-2xl">
              {fr.room.title}{" "}
              <span
                data-testid="room-code"
                className="text-rift-300 font-mono tracking-[0.25em]"
              >
                {room.code}
              </span>
            </h1>
            <span className="bg-rift-500/15 text-rift-200 w-fit rounded-full px-2 py-0.5 text-xs font-medium">
              {phaseLabel(room.phase)}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <SoundToggle />
          <Button variant="secondary" size="sm" onClick={copyLink}>
            {copied ? fr.room.linkCopied : fr.room.copyLink}
          </Button>
          {room.phase === "LOBBY" && (
            <Button
              variant="danger"
              size="sm"
              onClick={leave}
              disabled={pending}
            >
              {fr.room.leave}
            </Button>
          )}
          {room.phase !== "LOBBY" && (
            // Leaving is lobby-only; if the group is stuck (e.g. the host is
            // gone), anyone can start a new room from the home page.
            <Link
              href="/"
              className="text-ink-300 rounded-lg px-2.5 py-1 text-sm hover:bg-white/10 hover:text-white"
            >
              {fr.room.newRoom}
            </Link>
          )}
        </div>
      </div>
      <ErrorMessage code={error} />
    </header>
  );
}
