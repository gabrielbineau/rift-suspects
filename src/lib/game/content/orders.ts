import { pickOne, type Rng } from "../random";

export type OrderDifficulty = "easy" | "medium" | "hard";

export interface DroidOrder {
  id: string;
  difficulty: OrderDifficulty;
  text: string;
}

/** Orders sent to the Droïde during the game (REGLES.md §9). Original texts. */
export const DROID_ORDERS: readonly DroidOrder[] = [
  // Easy
  {
    id: "e01",
    difficulty: "easy",
    text: "Ping 5 fois un objectif neutre dans les 60 prochaines secondes.",
  },
  {
    id: "e02",
    difficulty: "easy",
    text: "Achète une Pink Ward et pose-la dans les 2 prochaines minutes.",
  },
  {
    id: "e03",
    difficulty: "easy",
    text: "Fais une danse (emote) à côté de ta tour la prochaine fois que tu rentres à la base.",
  },
  {
    id: "e04",
    difficulty: "easy",
    text: "Écris « on peut le faire » dans le chat de ton équipe.",
  },
  {
    id: "e05",
    difficulty: "easy",
    text: "Pose 3 balises de vision dans les 3 prochaines minutes.",
  },
  {
    id: "e06",
    difficulty: "easy",
    text: "Retourne à la base dans les 60 secondes, même si tu as encore de la vie.",
  },
  {
    id: "e07",
    difficulty: "easy",
    text: "À ton prochain retour, rentre à pied jusqu'à la base au lieu d'utiliser le rappel.",
  },
  {
    id: "e08",
    difficulty: "easy",
    text: "Ping « danger » sur ton propre champion 3 fois d'affilée.",
  },
  {
    id: "e09",
    difficulty: "easy",
    text: "Félicite un coéquipier dans le chat pour sa dernière action.",
  },
  {
    id: "e10",
    difficulty: "easy",
    text: "Achète une potion de soin à ton prochain retour, même si tu n'en as pas besoin.",
  },
  {
    id: "e11",
    difficulty: "easy",
    text: "Annonce à voix haute dans le vocal chaque fois que tu achètes un objet, jusqu'à ton prochain retour.",
  },
  {
    id: "e12",
    difficulty: "easy",
    text: "Va poser une balise de vision dans la rivière la plus proche.",
  },
  {
    id: "e13",
    difficulty: "easy",
    text: "Fais un ping « en route » vers une autre lane et va-y vraiment.",
  },
  {
    id: "e14",
    difficulty: "easy",
    text: "Utilise ton ultime dans les 90 prochaines secondes.",
  },
  {
    id: "e15",
    difficulty: "easy",
    text: "Reste au moins 20 secondes dans un buisson sans bouger.",
  },
  // Medium
  {
    id: "m01",
    difficulty: "medium",
    text: "Va voir une autre lane pendant 30 secondes.",
  },
  {
    id: "m02",
    difficulty: "medium",
    text: "Dis « gg » dans le chat de toutes les équipes à ton prochain kill.",
  },
  {
    id: "m03",
    difficulty: "medium",
    text: "Ne retourne pas à la base pendant les 3 prochaines minutes.",
  },
  {
    id: "m04",
    difficulty: "medium",
    text: "Prends le prochain camp de jungle que tu croises, même s'il n'est pas à toi.",
  },
  {
    id: "m05",
    difficulty: "medium",
    text: "Participe au prochain combat autour d'un objectif (dragon, baron ou héraut).",
  },
  {
    id: "m06",
    difficulty: "medium",
    text: "Achète un objet que tu n'as jamais construit sur ce champion.",
  },
  {
    id: "m07",
    difficulty: "medium",
    text: "Détruis une balise de vision adverse dans les 2 prochaines minutes.",
  },
  {
    id: "m08",
    difficulty: "medium",
    text: "Ne lance aucun sort pendant 30 secondes, puis lance-les tous d'un coup.",
  },
  {
    id: "m09",
    difficulty: "medium",
    text: "Suis le coéquipier de ton choix partout pendant 1 minute.",
  },
  {
    id: "m10",
    difficulty: "medium",
    text: "Ne fais aucun last hit pendant la prochaine minute.",
  },
  {
    id: "m11",
    difficulty: "medium",
    text: "Garde ton ultime en réserve jusqu'au prochain combat d'équipe.",
  },
  {
    id: "m12",
    difficulty: "medium",
    text: "Fais le tour complet de la jungle adverse en passant par l'entrée la plus proche.",
  },
  {
    id: "m13",
    difficulty: "medium",
    text: "Ping chaque sort d'invocateur adverse que tu vois être utilisé, pendant 2 minutes.",
  },
  {
    id: "m14",
    difficulty: "medium",
    text: "Vends ton objet le moins cher à ton prochain retour à la base.",
  },
  {
    id: "m15",
    difficulty: "medium",
    text: "Aide à prendre la prochaine tour, quelle que soit la lane.",
  },
  {
    id: "m16",
    difficulty: "medium",
    text: "Reste à côté d'une tour alliée pendant 45 secondes, sans t'éloigner.",
  },
  // Hard
  {
    id: "h01",
    difficulty: "hard",
    text: "Obtiens un kill ou une assistance dans les 2 prochaines minutes.",
  },
  {
    id: "h02",
    difficulty: "hard",
    text: "Ne meurs pas pendant les 5 prochaines minutes.",
  },
  {
    id: "h03",
    difficulty: "hard",
    text: "Vole un camp de la jungle adverse dans les 3 prochaines minutes.",
  },
  {
    id: "h04",
    difficulty: "hard",
    text: "Achète uniquement des objets défensifs à ton prochain retour.",
  },
  {
    id: "h05",
    difficulty: "hard",
    text: "Fais un flash « offensif » vers un adversaire dans les 2 prochaines minutes.",
  },
  {
    id: "h06",
    difficulty: "hard",
    text: "Joue sans regarder la mini-carte pendant 1 minute (un coéquipier peut te guider).",
  },
  {
    id: "h07",
    difficulty: "hard",
    text: "Ne parle plus dans le vocal pendant 2 minutes, communique uniquement par pings.",
  },
  {
    id: "h08",
    difficulty: "hard",
    text: "Engage le prochain combat d'équipe en premier.",
  },
  {
    id: "h09",
    difficulty: "hard",
    text: "Prends le dernier coup sur le prochain objectif neutre ou sur une tour.",
  },
  {
    id: "h10",
    difficulty: "hard",
    text: "Ne prends aucun dégât de tour pendant les 3 prochaines minutes.",
  },
  {
    id: "h11",
    difficulty: "hard",
    text: "Termine le prochain combat avec moins de la moitié de ta vie, mais vivant.",
  },
  {
    id: "h12",
    difficulty: "hard",
    text: "Change de lane avec un coéquipier pendant 2 minutes, sans le lui expliquer.",
  },
  {
    id: "h13",
    difficulty: "hard",
    text: "Garde au moins 1 500 pièces d'or en poche pendant 2 minutes avant de dépenser.",
  },
  {
    id: "h14",
    difficulty: "hard",
    text: "Ne retourne pas à la base avant ta prochaine mort ou ton prochain kill.",
  },
];

/** Picks an order not sent yet in this round (falls back to the whole bank once exhausted). */
export function pickOrder(
  rng: Rng,
  alreadySentIds: readonly string[] = [],
): DroidOrder {
  const fresh = DROID_ORDERS.filter((o) => !alreadySentIds.includes(o.id));
  return pickOne(rng, fresh.length > 0 ? fresh : DROID_ORDERS);
}
