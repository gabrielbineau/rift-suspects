import { pickOne, type Rng } from "../random";
import type { GameMode } from "../types";

export type OrderDifficulty = "easy" | "medium" | "hard";

export interface DroidOrder {
  id: string;
  difficulty: OrderDifficulty;
  /** Modes the order makes sense in (REGLES.md §2): ARAM has no ward, no jungle, no dragon… */
  modes: readonly GameMode[];
  text: string;
}

const BOTH: readonly GameMode[] = ["draft", "aram"];
const DRAFT: readonly GameMode[] = ["draft"];
const ARAM: readonly GameMode[] = ["aram"];

/** Orders sent to the Droïde during the game (REGLES.md §9). Original texts. */
export const DROID_ORDERS: readonly DroidOrder[] = [
  // Easy
  {
    id: "e01",
    difficulty: "easy",
    modes: DRAFT,
    text: "Ping 5 fois un objectif neutre dans les 60 prochaines secondes.",
  },
  {
    id: "e02",
    difficulty: "easy",
    modes: DRAFT,
    text: "Achète une Pink Ward et pose-la dans les 2 prochaines minutes.",
  },
  {
    id: "e03",
    difficulty: "easy",
    modes: DRAFT,
    text: "Fais une danse (emote) à côté de ta tour la prochaine fois que tu rentres à la base.",
  },
  {
    id: "e04",
    difficulty: "easy",
    modes: BOTH,
    text: "Écris « on peut le faire » dans le chat de ton équipe.",
  },
  {
    id: "e05",
    difficulty: "easy",
    modes: DRAFT,
    text: "Pose 3 balises de vision dans les 3 prochaines minutes.",
  },
  {
    id: "e06",
    difficulty: "easy",
    modes: DRAFT,
    text: "Retourne à la base dans les 60 secondes, même si tu as encore de la vie.",
  },
  {
    id: "e07",
    difficulty: "easy",
    modes: DRAFT,
    text: "À ton prochain retour, rentre à pied jusqu'à la base au lieu d'utiliser le rappel.",
  },
  {
    id: "e08",
    difficulty: "easy",
    modes: BOTH,
    text: "Ping « danger » sur ton propre champion 3 fois d'affilée.",
  },
  {
    id: "e09",
    difficulty: "easy",
    modes: BOTH,
    text: "Félicite un coéquipier dans le chat pour sa dernière action.",
  },
  {
    id: "e10",
    difficulty: "easy",
    modes: DRAFT,
    text: "Achète une potion de soin à ton prochain retour, même si tu n'en as pas besoin.",
  },
  {
    id: "e11",
    difficulty: "easy",
    modes: DRAFT,
    text: "Annonce à voix haute dans le vocal chaque fois que tu achètes un objet, jusqu'à ton prochain retour.",
  },
  {
    id: "e12",
    difficulty: "easy",
    modes: DRAFT,
    text: "Va poser une balise de vision dans la rivière la plus proche.",
  },
  {
    id: "e13",
    difficulty: "easy",
    modes: DRAFT,
    text: "Fais un ping « en route » vers une autre lane et va-y vraiment.",
  },
  {
    id: "e14",
    difficulty: "easy",
    modes: BOTH,
    text: "Utilise ton ultime dans les 90 prochaines secondes.",
  },
  {
    id: "e15",
    difficulty: "easy",
    modes: BOTH,
    text: "Reste au moins 20 secondes dans un buisson sans bouger.",
  },
  // Medium
  {
    id: "m01",
    difficulty: "medium",
    modes: DRAFT,
    text: "Va voir une autre lane pendant 30 secondes.",
  },
  {
    id: "m02",
    difficulty: "medium",
    modes: BOTH,
    text: "Dis « gg » dans le chat de toutes les équipes à ton prochain kill.",
  },
  {
    id: "m03",
    difficulty: "medium",
    modes: DRAFT,
    text: "Ne retourne pas à la base pendant les 3 prochaines minutes.",
  },
  {
    id: "m04",
    difficulty: "medium",
    modes: DRAFT,
    text: "Prends le prochain camp de jungle que tu croises, même s'il n'est pas à toi.",
  },
  {
    id: "m05",
    difficulty: "medium",
    modes: DRAFT,
    text: "Participe au prochain combat autour d'un objectif (dragon, baron ou héraut).",
  },
  {
    id: "m06",
    difficulty: "medium",
    modes: BOTH,
    text: "Achète un objet que tu n'as jamais construit sur ce champion.",
  },
  {
    id: "m07",
    difficulty: "medium",
    modes: DRAFT,
    text: "Détruis une balise de vision adverse dans les 2 prochaines minutes.",
  },
  {
    id: "m08",
    difficulty: "medium",
    modes: BOTH,
    text: "Ne lance aucun sort pendant 30 secondes, puis lance-les tous d'un coup.",
  },
  {
    id: "m09",
    difficulty: "medium",
    modes: BOTH,
    text: "Suis le coéquipier de ton choix partout pendant 1 minute.",
  },
  {
    id: "m10",
    difficulty: "medium",
    modes: BOTH,
    text: "Ne fais aucun last hit pendant la prochaine minute.",
  },
  {
    id: "m11",
    difficulty: "medium",
    modes: BOTH,
    text: "Garde ton ultime en réserve jusqu'au prochain combat d'équipe.",
  },
  {
    id: "m12",
    difficulty: "medium",
    modes: DRAFT,
    text: "Fais le tour complet de la jungle adverse en passant par l'entrée la plus proche.",
  },
  {
    id: "m13",
    difficulty: "medium",
    modes: BOTH,
    text: "Ping chaque sort d'invocateur adverse que tu vois être utilisé, pendant 2 minutes.",
  },
  {
    id: "m14",
    difficulty: "medium",
    modes: DRAFT,
    text: "Vends ton objet le moins cher à ton prochain retour à la base.",
  },
  {
    id: "m15",
    difficulty: "medium",
    modes: DRAFT,
    text: "Aide à prendre la prochaine tour, quelle que soit la lane.",
  },
  {
    id: "m16",
    difficulty: "medium",
    modes: BOTH,
    text: "Reste à côté d'une tour alliée pendant 45 secondes, sans t'éloigner.",
  },
  // Hard
  {
    id: "h01",
    difficulty: "hard",
    modes: BOTH,
    text: "Obtiens un kill ou une assistance dans les 2 prochaines minutes.",
  },
  {
    id: "h02",
    difficulty: "hard",
    modes: BOTH,
    text: "Ne meurs pas pendant les 5 prochaines minutes.",
  },
  {
    id: "h03",
    difficulty: "hard",
    modes: DRAFT,
    text: "Vole un camp de la jungle adverse dans les 3 prochaines minutes.",
  },
  {
    id: "h04",
    difficulty: "hard",
    modes: DRAFT,
    text: "Achète uniquement des objets défensifs à ton prochain retour.",
  },
  {
    id: "h05",
    difficulty: "hard",
    modes: BOTH,
    text: "Fais un flash « offensif » vers un adversaire dans les 2 prochaines minutes.",
  },
  {
    id: "h06",
    difficulty: "hard",
    modes: DRAFT,
    text: "Joue sans regarder la mini-carte pendant 1 minute (un coéquipier peut te guider).",
  },
  {
    id: "h07",
    difficulty: "hard",
    modes: BOTH,
    text: "Ne parle plus dans le vocal pendant 2 minutes, communique uniquement par pings.",
  },
  {
    id: "h08",
    difficulty: "hard",
    modes: BOTH,
    text: "Engage le prochain combat d'équipe en premier.",
  },
  {
    id: "h09",
    difficulty: "hard",
    modes: DRAFT,
    text: "Prends le dernier coup sur le prochain objectif neutre ou sur une tour.",
  },
  {
    id: "h10",
    difficulty: "hard",
    modes: BOTH,
    text: "Ne prends aucun dégât de tour pendant les 3 prochaines minutes.",
  },
  {
    id: "h11",
    difficulty: "hard",
    modes: BOTH,
    text: "Termine le prochain combat avec moins de la moitié de ta vie, mais vivant.",
  },
  {
    id: "h12",
    difficulty: "hard",
    modes: DRAFT,
    text: "Change de lane avec un coéquipier pendant 2 minutes, sans le lui expliquer.",
  },
  {
    id: "h13",
    difficulty: "hard",
    modes: DRAFT,
    text: "Garde au moins 1 500 pièces d'or en poche pendant 2 minutes avant de dépenser.",
  },
  {
    id: "h14",
    difficulty: "hard",
    modes: DRAFT,
    text: "Ne retourne pas à la base avant ta prochaine mort ou ton prochain kill.",
  },
  // ARAM only (Abîme hurlant: one lane, health packs, shopping when dead)
  {
    id: "a01",
    difficulty: "easy",
    modes: ARAM,
    text: "Si tu as le sort d'invocateur Boule de neige, touche un adversaire avec dans les 2 prochaines minutes. Sinon, utilise un de tes sorts d'invocateur.",
  },
  {
    id: "a02",
    difficulty: "easy",
    modes: ARAM,
    text: "Ramasse le prochain pack de soin de ton côté du pont, même si tu as toute ta vie.",
  },
  {
    id: "a03",
    difficulty: "easy",
    modes: ARAM,
    text: "Donne un Poro-Snax à un poro dans la prochaine minute.",
  },
  {
    id: "a04",
    difficulty: "easy",
    modes: ARAM,
    text: "Fais une danse (emote) dès que tu réapparais après ta prochaine mort.",
  },
  {
    id: "a05",
    difficulty: "easy",
    modes: ARAM,
    text: "Écris « l'ARAM, c'est le meilleur mode » dans le chat de ton équipe.",
  },
  {
    id: "a06",
    difficulty: "easy",
    modes: ARAM,
    text: "Ping 3 fois le pack de soin le plus proche, puis laisse-le à un coéquipier.",
  },
  {
    id: "a07",
    difficulty: "easy",
    modes: ARAM,
    text: "Longe le bord du pont, sans passer au milieu, pendant 30 secondes.",
  },
  {
    id: "a08",
    difficulty: "easy",
    modes: ARAM,
    text: "Reste derrière tes sbires pendant les 45 prochaines secondes.",
  },
  {
    id: "a09",
    difficulty: "easy",
    modes: ARAM,
    text: "À ta prochaine mort, annonce à voix haute dans le vocal chaque objet que tu achètes.",
  },
  {
    id: "a10",
    difficulty: "easy",
    modes: ARAM,
    text: "Ping « en route » sur le prochain coéquipier qui ramasse un pack de soin, et rejoins-le.",
  },
  {
    id: "a11",
    difficulty: "medium",
    modes: ARAM,
    text: "Ne ramasse aucun pack de soin pendant les 3 prochaines minutes.",
  },
  {
    id: "a12",
    difficulty: "medium",
    modes: ARAM,
    text: "À ta prochaine mort, achète un objet que tu n'avais pas prévu de faire sur ce champion.",
  },
  {
    id: "a13",
    difficulty: "medium",
    modes: ARAM,
    text: "Touche au moins deux adversaires avec un même sort dans les 2 prochaines minutes.",
  },
  {
    id: "a14",
    difficulty: "medium",
    modes: ARAM,
    text: "Reste à portée de ta tour la plus avancée pendant 1 minute, quoi qu'il arrive.",
  },
  {
    id: "a15",
    difficulty: "medium",
    modes: ARAM,
    text: "Va frapper au moins une fois la tour adverse la plus proche dans les 2 prochaines minutes.",
  },
  {
    id: "a16",
    difficulty: "medium",
    modes: ARAM,
    text: "Cache-toi dans le buisson le plus proche de l'ennemi et attends-y une cible pendant 20 secondes.",
  },
  {
    id: "a17",
    difficulty: "medium",
    modes: ARAM,
    text: "Au prochain combat, protège le coéquipier qui a le moins de vie (soin, bouclier ou en restant devant lui).",
  },
  {
    id: "a18",
    difficulty: "medium",
    modes: ARAM,
    text: "Ne recule pas derrière ta tour la plus avancée pendant les 2 prochaines minutes.",
  },
  {
    id: "a19",
    difficulty: "medium",
    modes: ARAM,
    text: "Dis dans le vocal quel champion tu aurais voulu avoir et défends ton choix pendant 30 secondes.",
  },
  {
    id: "a20",
    difficulty: "medium",
    modes: ARAM,
    text: "À ta prochaine mort, dépense tout ton or, sans garder une seule pièce.",
  },
  {
    id: "a21",
    difficulty: "medium",
    modes: ARAM,
    text: "Achève au moins 5 sbires dans la prochaine minute.",
  },
  {
    id: "a22",
    difficulty: "medium",
    modes: ARAM,
    text: "Au prochain combat, vise uniquement le champion adverse qui a le plus de vie.",
  },
  {
    id: "a23",
    difficulty: "hard",
    modes: ARAM,
    text: "Obtiens un kill ou une assistance dans les 10 secondes qui suivent la prise d'un pack de soin.",
  },
  {
    id: "a24",
    difficulty: "hard",
    modes: ARAM,
    text: "Ne meurs pas pendant les 4 prochaines minutes, sans ramasser un seul pack de soin.",
  },
  {
    id: "a25",
    difficulty: "hard",
    modes: ARAM,
    text: "Sois le dernier de ton équipe encore en vie à la fin du prochain combat d'équipe.",
  },
  {
    id: "a26",
    difficulty: "hard",
    modes: ARAM,
    text: "Participe à la destruction d'une tour ou d'un inhibiteur dans les 3 prochaines minutes.",
  },
  {
    id: "a27",
    difficulty: "hard",
    modes: ARAM,
    text: "Pendant 2 minutes, n'utilise ton ultime que pour achever un adversaire.",
  },
  {
    id: "a28",
    difficulty: "hard",
    modes: ARAM,
    text: "Obtiens un kill ou une assistance depuis un buisson.",
  },
  {
    id: "a29",
    difficulty: "hard",
    modes: ARAM,
    text: "À ta prochaine mort, n'achète rien : garde ton or jusqu'à la mort suivante.",
  },
  {
    id: "a30",
    difficulty: "hard",
    modes: ARAM,
    text: "Pendant tout le prochain combat, reste entre l'ennemi et le coéquipier le plus fragile.",
  },
  {
    id: "a31",
    difficulty: "easy",
    modes: ARAM,
    text: "Danse pendant 5 secondes après ton prochain kill.",
  },
];

/** Picks an order not sent yet in this round (falls back to the whole bank once exhausted). */
/** Orders that make sense in a mode. */
export function ordersOfMode(mode: GameMode): DroidOrder[] {
  return DROID_ORDERS.filter((o) => o.modes.includes(mode));
}

/** A random order of the mode, not sent yet if any is left. */
export function pickOrder(
  rng: Rng,
  mode: GameMode,
  alreadySentIds: readonly string[] = [],
): DroidOrder {
  const orders = ordersOfMode(mode);
  const fresh = orders.filter((o) => !alreadySentIds.includes(o.id));
  return pickOne(rng, fresh.length > 0 ? fresh : orders);
}
