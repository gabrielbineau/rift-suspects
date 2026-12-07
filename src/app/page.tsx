import { HomeForms } from "@/components/home/HomeForms";
import { fr } from "@/lib/i18n/fr";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-4xl font-bold tracking-tight">
          {fr.common.appName}
        </h1>
        <p className="text-zinc-400">{fr.common.tagline}</p>
      </header>
      <HomeForms />
    </main>
  );
}
