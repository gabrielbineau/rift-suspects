import { HomeForms } from "@/components/home/HomeForms";
import { LogoMark } from "@/components/ui/Logo";
import { fr } from "@/lib/i18n/fr";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      <header className="flex flex-col items-center gap-3 text-center">
        <LogoMark className="size-16 drop-shadow-[0_0_24px_rgb(173_120_255/0.45)]" />
        <h1 className="text-rift-gradient text-4xl font-black tracking-tight sm:text-5xl">
          {fr.common.appName}
        </h1>
        <p className="text-ink-300">{fr.common.tagline}</p>
      </header>

      <ol className="text-ink-300 grid grid-cols-3 gap-2 text-center text-xs">
        {fr.home.steps.map((step, i) => (
          <li
            key={step}
            className="bg-ink-900/50 flex flex-col items-center gap-1 rounded-xl border border-white/5 px-2 py-3"
          >
            <span className="bg-rift-500/20 text-rift-200 flex size-6 items-center justify-center rounded-full font-bold">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>

      <HomeForms />
    </main>
  );
}
