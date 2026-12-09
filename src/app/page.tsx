import { HomeForms } from "@/components/home/HomeForms";
import { RulesButton } from "@/components/rules/RulesOverlay";
import { LogoMark } from "@/components/ui/Logo";
import { fr } from "@/lib/i18n/fr";

export default function Home() {
  return (
    <main
      id="contenu"
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10"
    >
      <header className="flex flex-col items-center gap-3 text-center">
        <LogoMark className="size-16 drop-shadow-[0_0_24px_rgb(173_120_255/0.45)]" />
        <h1 className="text-rift-gradient text-4xl font-black tracking-tight sm:text-5xl">
          {fr.common.appName}
        </h1>
        <p className="text-ink-300">{fr.common.tagline}</p>
        <RulesButton />
      </header>

      <ol className="grid grid-cols-3 gap-2 text-center text-xs text-ink-300">
        {fr.home.steps.map((step, i) => (
          <li
            key={step}
            className="flex flex-col items-center gap-1 rounded-xl border border-white/5 bg-ink-900/50 px-2 py-3"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-rift-500/20 font-bold text-rift-200">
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
