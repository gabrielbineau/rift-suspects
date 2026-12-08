import { Suspense } from "react";
import { RoomView } from "@/components/room/RoomView";
import { fr } from "@/lib/i18n/fr";

/** Room page: everything below is live (Realtime), so it renders on the client. */
export default function RoomPage({ params }: PageProps<"/room/[code]">) {
  return (
    <main
      id="contenu"
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6"
    >
      <Suspense fallback={<p className="text-ink-400">{fr.common.loading}</p>}>
        <RoomLoader params={params} />
      </Suspense>
    </main>
  );
}

async function RoomLoader({
  params,
}: Pick<PageProps<"/room/[code]">, "params">) {
  const { code } = await params;
  return <RoomView code={decodeURIComponent(code).toUpperCase()} />;
}
