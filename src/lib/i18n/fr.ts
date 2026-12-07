import type { RoleId, ScoreLineKey } from "@/lib/game/types";

interface RoleText {
  name: string;
  objective: string;
  description: string;
}

/** All French UI texts. Grouped here to prepare a future translation. */
export const fr = {
  roles: {
    impostor: {
      name: "Imposteur",
      objective: "Faire perdre ton équipe sans te faire démasquer.",
      description:
        "Sabote en douceur : un mauvais engage, un objectif oublié… mais garde l'air innocent au moment du débat.",
    },
    superhero: {
      name: "Super-héros",
      objective:
        "Gagner à tout prix, et finir premier de ton équipe en kills, dégâts ou assists.",
      description:
        "La défaite te coûte cher. Tu n'as rien à cacher : être démasqué ne te fait perdre aucun point.",
    },
    serpentine: {
      name: "Serpentin",
      objective:
        "Gagner tout en étant celui de ton équipe qui meurt le plus et qui inflige le plus de dégâts.",
      description:
        "Fonce, meurs, recommence : ton équipe doit quand même l'emporter.",
    },
    droid: {
      name: "Droïde",
      objective:
        "Gagner en obéissant aux ordres que le site t'envoie pendant la partie.",
      description:
        "Garde ton téléphone à portée : un nouvel ordre tombe toutes les quelques minutes.",
    },
    twoFace: {
      name: "Double-face",
      objective:
        "Faire gagner ton équipe en mode allié, la faire perdre en mode imposteur. Ton camp change toutes les 7 minutes.",
      description:
        "Seul compte le mode que tu as au moment où la partie se termine. Le site te prévient à chaque bascule.",
    },
    romeo: {
      name: "Roméo",
      objective: "Gagner, et mourir chaque fois que ton âme sœur meurt.",
      description:
        "Ton âme sœur est un coéquipier tiré au hasard. Elle ne sait pas qu'elle l'est.",
    },
    swindler: {
      name: "Escroc",
      objective:
        "Te faire désigner Imposteur par un maximum de coéquipiers, tout en gagnant la partie.",
      description:
        "Aie l'air louche, mais pas trop : perdre la partie te coûte cher.",
    },
    oracle: {
      name: "Oracle",
      objective: "Gagner la partie.",
      description:
        "Tu connais le rôle exact d'un coéquipier (jamais l'Imposteur).",
    },
    chatterbox: {
      name: "Bavard",
      objective:
        "Gagner, en plaçant ton mot secret dans le vocal sans te faire remarquer.",
      description:
        "Glisse ton mot l'air de rien : personne ne doit deviner qu'il était imposé.",
    },
  } satisfies Record<RoleId, RoleText>,

  scoreLines: {
    correctGuess: "Vote correct",
    wrongGuess: "Vote incorrect",
    discovered: "Coéquipier qui a découvert ton rôle",
    undiscovered: "Coéquipier qui n'a pas découvert ton rôle",
    win: "Victoire",
    loss: "Défaite",
    notDesignatedImpostor: "Coéquipier qui ne t'a pas désigné Imposteur",
    designatedImpostor: "Coéquipier qui t'a désigné Imposteur",
    topDamage: "Plus de dégâts de l'équipe",
    topAssists: "Plus d'assists de l'équipe",
    topKills: "Plus de kills de l'équipe",
    topDeaths: "Plus de morts de l'équipe",
    goodTiming: "Bon timing",
    ruleRespected: "Consigne respectée",
  } satisfies Record<ScoreLineKey, string>,

  /** Messages for the error codes returned by Server Actions. */
  errors: {
    NOT_SIGNED_IN: "Session expirée. Recharge la page.",
    INVALID_INPUT: "Données invalides.",
    ROOM_NOT_FOUND: "Salon introuvable. Vérifie le code.",
    NOT_A_MEMBER: "Tu ne fais pas partie de ce salon.",
    NOT_HOST: "Seul l'hôte peut faire ça.",
    INVALID_TRANSITION: "Action impossible à ce moment de la partie.",
    INVALID_TEAMS: "Chaque équipe doit compter entre 3 et 5 joueurs.",
    NOT_ENOUGH_ROLES: "Pas assez de rôles actifs pour remplir les équipes.",
    CONFLICT: "Quelqu'un a agi en même temps. Réessaie.",
    UNKNOWN: "Une erreur est survenue. Réessaie.",
  },
} as const;
