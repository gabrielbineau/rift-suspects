import type { AwardId } from "@/lib/game/awards";
import type {
  BipolarMood,
  GameMode,
  GameOutcome,
  Phase,
  RoleId,
  ScoreLineKey,
  TeamId,
  TwoFaceMode,
} from "@/lib/game/types";

interface RoleText {
  name: string;
  objective: string;
  description: string;
}

/** "s" when a French noun needs the plural. */
const plural = (count: number) => (Math.abs(count) > 1 ? "s" : "");

/** All French UI texts. Grouped here to prepare a future translation. */
export const fr = {
  roles: {
    impostor: {
      name: "Imposteur",
      objective: "Faire perdre ton équipe sans te faire démasquer.",
      description:
        "Sabote en douceur : un mauvais engage, un objectif oublié… mais garde l'air innocent au moment du vote.",
    },
    superhero: {
      name: "Super-héros",
      objective:
        "Gagner à tout prix, et finir premier de ton équipe en kills, en dégâts et en assists.",
      description:
        "Chaque classement où tu finis premier rapporte un bonus, et ils se cumulent. La défaite te coûte cher. Tu n'as rien à cacher : être démasqué ne te fait perdre aucun point.",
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
        "Faire gagner ton équipe en mode allié, la faire perdre en mode imposteur. Ton camp change à intervalle régulier.",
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
    neophyte: {
      name: "Néophyte",
      objective: "Gagner la partie en choisissant les pires augments.",
      description: "Choisis systématiquement le pire augment possible.",
    },
    mime: {
      name: "Mime",
      objective:
        "Gagner la partie en achetant uniquement des objets déjà construits par un allié ou un ennemi.",
      description:
        "Avant chaque achat, regarde les inventaires : tu ne peux copier que ce que quelqu'un a déjà terminé.",
    },
    thief: {
      name: "Voleur",
      objective:
        "Gagner la partie en ayant le plus de kills et le moins de dégâts de ton équipe.",
      description:
        "Laisse les autres faire le travail et vole les kills au dernier moment.",
    },
    bipolar: {
      name: "Bipolaire",
      objective: "Gagner la partie.",
      description:
        "Ton comportement alterne entre extrêmement toxique et super good vibes. Tu reçois une alerte régulièrement pour changer de comportement : change dès que tu la reçois.",
    },
    chatterbox: {
      name: "Bavard",
      objective:
        "Gagner, en plaçant tes mots secrets dans le vocal sans te faire remarquer.",
      description:
        "Glisse tes mots l'air de rien. Si personne ne te démasque, tu gagnes ou perds des points selon la part de mots placés.",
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
    fewestDamage: "Moins de dégâts de l'équipe",
    goodTiming: "Bon timing",
    ruleRespected: "Consigne respectée",
    wordsUnder25: "Mots placés : moins de 25 %",
    wordsUnder50: "Mots placés : de 25 à 50 %",
    wordsOver50: "Mots placés : de 50 à 75 %",
    wordsOver75: "Mots placés : plus de 75 %",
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
    NICKNAME_EMPTY: "Choisis un pseudo.",
    NICKNAME_TOO_LONG: "Ton pseudo doit faire 20 caractères maximum.",
    NICKNAME_TAKEN: "Ce pseudo est déjà pris dans le salon.",
    ROOM_FULL: "Le salon est complet.",
    TEAM_FULL: "Cette équipe est complète (5 joueurs maximum).",
    NOT_IN_LOBBY:
      "La partie a déjà commencé : c'est possible seulement dans le lobby.",
    WRONG_FORMAT: "Il n'y a qu'une équipe dans ce salon.",
    PLAYER_NOT_FOUND: "Ce joueur n'est plus dans le salon.",
    GAME_ALREADY_STARTED: "Le chrono de la partie est déjà lancé.",
    CANNOT_KICK_SELF:
      "Tu ne peux pas t'expulser toi-même. Utilise « Quitter ».",
    RESULTS_MISSING:
      "Il manque le résultat ou la durée d'une équipe avant de valider.",
    INVALID_VOTE: "Attribue un rôle actif à chacun de tes coéquipiers.",
    ALREADY_VOTED: "Ton vote est déjà verrouillé.",
    TOO_EARLY: "Le chrono n'est pas encore terminé.",
    UNKNOWN: "Une erreur est survenue. Réessaie.",
  },

  common: {
    appName: "Rift Suspects",
    tagline:
      "Le jeu de déduction à jouer entre amis pendant ta partie de League of Legends.",
    legal:
      "Projet fan non affilié à Riot Games ni à Solary. League of Legends est une marque de Riot Games, Inc.",
    loading: "Chargement…",
    signingIn: "Connexion…",
    signInFailed: "Impossible de se connecter. Recharge la page.",
    backHome: "Retour à l'accueil",
    skipToContent: "Aller au contenu",
    you: "toi",
    host: "Hôte",
    online: "En ligne",
    offline: "Hors ligne",
  },

  home: {
    createTitle: "Créer un salon",
    joinTitle: "Rejoindre un salon",
    nickname: "Pseudo",
    nicknamePlaceholder: "Ton pseudo (20 caractères max)",
    format: "Format",
    code: "Code du salon",
    codePlaceholder: "ABCDE",
    create: "Créer",
    join: "Rejoindre",
    steps: [
      "Reçois un rôle secret",
      "Joue ta partie de LoL",
      "Démasque tes coéquipiers",
    ],
  },

  gameModes: {
    draft: {
      label: "Draft",
      hint: "Faille de l'invocateur : partie normale ou classée.",
    },
    aram: {
      label: "ARAM",
      hint: "Abîme hurlant : une seule voie, champions aléatoires.",
    },
  } satisfies Record<GameMode, { label: string; hint: string }>,

  formats: {
    single: {
      label: "1 équipe",
      hint: "3 à 5 joueurs dans la même équipe LoL.",
    },
    duo: {
      label: "2 équipes",
      hint: "Deux équipes de 3 à 5 joueurs, l'une contre l'autre.",
    },
  },

  room: {
    title: "Salon",
    copyLink: "Copier le lien",
    linkCopied: "Lien copié !",
    leave: "Quitter le salon",
    leaveConfirm: "Quitter le salon ?",
    newRoom: "Créer un nouveau salon",
    joinThisRoom: (code: string) => `Rejoindre le salon ${code}`,
    kicked: "Tu as été expulsé du salon.",
    phaseSoon: "Cette phase arrive bientôt.",
    phaseAnnounce: (phase: string) => `Nouvelle phase : ${phase}`,
    phases: {
      LOBBY: "Lobby",
      REVEAL: "Révélation des rôles",
      PLAYING: "Partie en cours",
      STATS: "Saisie des stats",
      VOTING: "Vote",
      SCORING: "Résultats",
      FINISHED: "Partie terminée",
    } satisfies Record<Phase, string>,
  },

  lobby: {
    team: (team: TeamId) => `Équipe ${team}`,
    players: "Joueurs",
    joinTeam: "Rejoindre",
    moveTo: (team: TeamId) => `→ ${team}`,
    moveToLabel: (nickname: string, team: TeamId) =>
      `Déplacer ${nickname} dans l'équipe ${team}`,
    kick: "Expulser",
    kickConfirm: (nickname: string) => `Expulser ${nickname} du salon ?`,
    balance: "Équilibrer les équipes",
    empty: "Personne pour l'instant.",
    teamStatus: (team: TeamId, count: number, min: number, max: number) =>
      count < min
        ? `Équipe ${team} : ${count} joueur${count > 1 ? "s" : ""}, il en faut au moins ${min} ✖`
        : count > max
          ? `Équipe ${team} : ${count} joueurs, ${max} maximum ✖`
          : `Équipe ${team} : ${count}/${max} ✔`,
    strayPlayers: (count: number) =>
      `${count} joueur${count > 1 ? "s" : ""} en équipe B alors qu'il n'y a qu'une équipe ✖`,
    rolesStatus: (needed: number, available: number) =>
      `Rôles actifs (hors Imposteur) : ${available}, il en faut au moins ${needed} ✖`,
    start: "Lancer la manche",
    unsavedSettings:
      "Réglages modifiés mais pas enregistrés : enregistre-les avant de lancer la manche.",
    waitingForHost: "En attente du lancement par l'hôte…",
    shareHint: "Partage le code ou le lien à tes amis pour qu'ils rejoignent.",
  },

  twoFaceModes: {
    ally: "allié",
    impostor: "imposteur",
  } satisfies Record<TwoFaceMode, string>,

  bipolarMoods: {
    toxic: "extrêmement toxique",
    goodVibes: "super good vibes",
  } satisfies Record<BipolarMood, string>,

  /** Secret info shown on the player's own role card only. */
  secret: {
    soulmate: (nickname: string) => `Ton âme sœur : ${nickname}`,
    soulmateHint: "Meurs à chaque fois qu'elle meurt. Elle n'en sait rien.",
    oracle: (nickname: string, role: string) =>
      `Ta vision : ${nickname} est ${role}`,
    word: (word: string) => `Ton 1er mot secret : « ${word} »`,
    wordEvery: (minutes: number) =>
      `Un nouveau mot arrive toutes les ${minutes} min de jeu après le top départ.`,
    twoFaceStart: (mode: string) => `Tu commences en mode ${mode}.`,
    droid: (min: number, max: number) =>
      min === max
        ? `Ton 1er ordre arrive au top départ, puis un nouveau toutes les ${min} min.`
        : `Ton 1er ordre arrive au top départ, puis un nouveau toutes les ${min} à ${max} min.`,
    twoFaceEvery: (minutes: number) =>
      `Ton camp change toutes les ${minutes} min de jeu.`,
    bipolarStart: (mood: string) => `Tu commences en mode ${mood}.`,
    bipolarEvery: (min: number, max: number) =>
      min === max
        ? `Tu changes de comportement toutes les ${min} min de jeu après le top départ, à chaque alerte.`
        : `Tu changes de comportement toutes les ${min} à ${max} min de jeu après le top départ, à chaque alerte (au hasard).`,
    unknownPlayer: "un coéquipier",
  },

  reveal: {
    title: "Ton rôle secret",
    hold: "Maintiens appuyé pour voir ton rôle",
    holdHint: "Vérifie que personne ne regarde ton écran.",
    release: "Relâche pour cacher",
    loading: "Chargement de ton rôle…",
    seen: "J'ai vu",
    seenDone: "C'est noté ! En attente des autres joueurs…",
    progress: (seen: number, total: number) =>
      `${seen}/${total} joueurs ont vu leur rôle`,
    force: "Passer à la partie sans attendre",
    forceConfirm:
      "Tout le monde n'a pas encore vu son rôle. Lancer la partie quand même ?",
  },

  playing: {
    clockLabel: "Temps de jeu",
    notStarted: "Lancez la partie de LoL.",
    hostStartHint:
      "Appuie sur « Top départ » quand le chrono de LoL affiche 0:00.",
    waitingStart: "En attente du top départ de l'hôte…",
    start: "Top départ",
    end: "Partie terminée",
    endConfirm: "La partie de LoL est finie ? On passe à la saisie des stats.",
    holdObjective: "Maintiens appuyé pour revoir ton rôle",
    newSecret:
      "Nouvelle info secrète ! Maintiens ta carte appuyée pour la voir.",
    twoFaceNow: (mode: string) => `Tu es en mode ${mode}`,
    twoFaceNext: (clock: string) => `Prochaine bascule dans ${clock}`,
    twoFaceBeforeStart: "Ton mode commence à changer après le top départ.",
    bipolarNow: (mood: string) => `Sois ${mood}`,
    bipolarSwitches: (count: number) =>
      count === 0
        ? "Pas encore de changement : garde ce comportement jusqu'à la prochaine alerte."
        : `${count} changement${count > 1 ? "s" : ""} depuis le top départ. Garde ce comportement jusqu'à la prochaine alerte.`,
    droidTitle: "Tes ordres",
    wordsTitle: "Tes mots secrets",
    wordAtReveal: "Reçu avec ton rôle",
    droidNone: "Pas encore d'ordre : le premier arrive au top départ.",
    droidSentAt: (clock: string) => `Reçu à ${clock}`,
    screenOn: "L'écran reste allumé pendant la partie.",
  },

  outcomes: {
    win: "Victoire",
    loss: "Défaite",
  } satisfies Record<GameOutcome, string>,

  stats: {
    title: "Saisie des stats",
    myStats: "Tes stats de fin de partie",
    myStatsHint: "Recopie-les depuis l'écran de fin de LoL.",
    editFor: (nickname: string) => `Stats de ${nickname}`,
    kills: "Kills",
    deaths: "Morts",
    assists: "Assists",
    damage: "Dégâts aux champions",
    save: "Enregistrer",
    saved: "Stats enregistrées ✔",
    cancel: "Annuler",
    teamResults: "Résultat des équipes",
    teamResultsHint:
      "La durée est pré-remplie avec le chrono du site : corrige-la avec l'écran de fin de LoL.",
    sameGame: "Même partie (l'autre équipe a le résultat inverse)",
    result: "Résultat",
    duration: "Durée de la partie",
    minutes: "min",
    seconds: "s",
    saveResult: "Enregistrer le résultat",
    resultSaved: "Résultat enregistré ✔",
    resultMissing: "à saisir",
    recap: "Récapitulatif",
    player: "Joueur",
    notEntered: "non saisi",
    leadersLegend: "En jaune : le premier de l'équipe (égalités comprises).",
    leader: "(premier de l'équipe)",
    teamStats: "Stats de ton équipe",
    secretInfo: "Tes infos secrètes",
    wordsHint:
      "Coche les mots que tu as vraiment placés dans le vocal. Un mot non coché compte comme non dit.",
    wordsCount: (said: number, total: number) =>
      `${said} / ${total} mot${total > 1 ? "s" : ""} placé${said > 1 ? "s" : ""}`,
    correct: "Corriger",
    entered: (done: number, total: number) =>
      `${done}/${total} joueurs ont saisi leurs stats`,
    validate: "Valider et passer au vote",
    validateMissing: (count: number) =>
      `${count} joueur${count > 1 ? "s n'ont" : " n'a"} pas saisi ses stats : elles compteront comme 0. Valider quand même ?`,
    waitingHost: "L'hôte vérifie les saisies et valide.",
    teamResult: (team: string, outcome: string, duration: string) =>
      `${team} : ${outcome} en ${duration}`,
  },

  rules: {
    title: "Règles du jeu",
    description:
      "Rôles, déroulé d'une manche, vote et barème des points de Rift Suspects.",
    contents: "Sommaire",
    link: "Règles du jeu",
    short: "Règles",
    close: "Fermer",
  },

  sound: {
    label: "Sons",
    turnOn: "Activer les sons",
    turnOff: "Couper les sons",
    volume: "Volume",
    secretAlerts: "Son des alertes secrètes",
    secretAlertsHint:
      "Nouvel ordre du Droïde, bascule du Double-face. Coupe-le si ton micro risque de le capter.",
  },

  timer: {
    left: "Temps restant",
    over: "Temps écoulé",
  },

  voting: {
    title: "Vote",
    hint: "Débattez en vocal, puis devine le rôle de chacun de tes coéquipiers. Un même rôle peut être donné plusieurs fois.",
    pick: "Choisis un rôle",
    roleFor: (nickname: string) => `Rôle de ${nickname}`,
    ruleQuestion: "A-t-il respecté sa consigne ?",
    yes: "Oui",
    no: "Non",
    submit: "Valider mon vote",
    submitConfirm: "Une fois validé, ton vote est verrouillé. Valider ?",
    locked: "Vote verrouillé ✔ En attente des autres joueurs…",
    progress: (done: number, total: number) =>
      `${done}/${total} joueurs ont voté`,
    done: "a voté",
    pending: "réfléchit…",
  },

  scoring: {
    title: "Résultats de la manche",
    roundOf: (round: number, total: number) => `Manche ${round}/${total}`,
    realRole: "Son vrai rôle",
    guessedBy: "Ce que ses coéquipiers ont voté",
    noVote: "pas de vote",
    points: "Points de la manche",
    noPoints: "Aucun point cette manche.",
    roundTotal: "Total de la manche",
    line: (label: string, count: number) =>
      count > 1 ? `${label} × ${count}` : label,
    next: "Joueur suivant",
    showAll: "Tout révéler",
    ranking: "Classement général",
    total: (points: number) => `${points} pt${Math.abs(points) > 1 ? "s" : ""}`,
    nextRound: "Manche suivante",
    nextRoundMode: "Mode de la manche suivante",
    finish: "Terminer la partie",
    finishConfirm: "Terminer la partie maintenant ?",
    lastRound: "C'était la dernière manche.",
    waitingHost: "En attente de l'hôte pour la suite…",
    loading: "Calcul des points…",
  },

  finished: {
    title: "Partie terminée",
    roundsPlayed: (count: number) =>
      `${count} manche${plural(count)} jouée${plural(count)}`,
    podium: "Podium",
    place: (rank: number) => (rank === 1 ? "1er" : `${rank}e`),
    awards: "Distinctions",
    noAwards: "Aucune distinction cette fois-ci.",
    award: {
      detective: {
        title: "Meilleur détective",
        detail: (value: number) =>
          `${value} vote${plural(value)} correct${plural(value)}`,
      },
      stealthiestImpostor: {
        title: "Imposteur le plus discret",
        detail: (value: number, outOf: number) =>
          `${value} coéquipier${plural(value)} trompé${plural(value)} sur ${outOf}`,
      },
      mostSuspected: {
        title: "Le plus soupçonné",
        detail: (value: number) => `Désigné Imposteur ${value} fois`,
      },
      openBook: {
        title: "Livre ouvert",
        detail: (value: number) => `Rôle découvert ${value} fois`,
      },
    } satisfies Record<
      AwardId,
      { title: string; detail: (value: number, outOf: number) => string }
    >,
    history: "Historique des manches",
    player: "Joueur",
    roundShort: (round: number) => `M${round}`,
    total: "Total",
    replay: "Rejouer avec les mêmes joueurs",
    replayHint:
      "Mêmes joueurs, mêmes équipes et mêmes réglages : retour au lobby et les points repartent de zéro.",
    replayConfirm:
      "Rejouer avec les mêmes joueurs ? Les points et l'historique de cette partie seront effacés.",
    waitingHost: "L'hôte peut relancer une partie avec les mêmes joueurs.",
    loading: "Chargement du bilan…",
    error: "Impossible de charger le bilan de la partie.",
  },

  settings: {
    title: "Réglages",
    summaryTitle: "Réglages de la partie",
    format: "Format",
    roles: "Rôles actifs",
    houseRole: "maison",
    requires: (role: string) => `nécessite : ${role}`,
    impostors: "Imposteurs par équipe",
    impostorsHint: "Le 2ᵉ Imposteur ne s'applique qu'aux équipes de 5.",
    impostorsOff:
      "L'Imposteur n'est pas actif : aucun Imposteur ne sera distribué.",
    duplicateRoles: "Rôles en double",
    duplicateRolesHint:
      "Chaque joueur tire un rôle au hasard : plusieurs coéquipiers peuvent avoir le même rôle, sans limite. L'Imposteur garde son nombre fixe.",
    rounds: "Nombre de manches",
    votingSeconds: "Durée du débat et du vote (secondes)",
    gameMode: "Mode de jeu",
    rolesOfMode: (mode: string) => `Rôles actifs en ${mode}`,
    timings: "Rythme des rôles",
    timingsHint:
      "En minutes de jeu, à partir du top départ. Le 1er ordre du Droïde arrive dès le top départ.",
    droidOrderMinMinutes: "Droïde : écart minimum entre deux ordres (min)",
    droidOrderMaxMinutes: "Droïde : écart maximum entre deux ordres (min)",
    droidMinAboveMax:
      "Pour le Droïde, le minimum ne peut pas dépasser le maximum.",
    twoFaceSwitchMinutes: "Double-face : intervalle entre deux bascules (min)",
    bipolarMinMinutes: "Bipolaire : écart minimum entre deux changements (min)",
    bipolarMaxMinutes: "Bipolaire : écart maximum entre deux changements (min)",
    bipolarMinAboveMax:
      "Pour le Bipolaire, le minimum ne peut pas dépasser le maximum.",
    chatterboxWordMinutes: "Bavard : intervalle entre deux mots (min)",
    timingsSummary: (t: {
      droidMin: number;
      droidMax: number;
      twoFace: number;
      bipolarMin: number;
      bipolarMax: number;
      chatterbox: number;
    }) =>
      `Droïde : un ordre toutes les ${t.droidMin === t.droidMax ? t.droidMin : `${t.droidMin} à ${t.droidMax}`} min · Double-face : bascule toutes les ${t.twoFace} min · Bipolaire : change toutes les ${t.bipolarMin === t.bipolarMax ? t.bipolarMin : `${t.bipolarMin} à ${t.bipolarMax}`} min · Bavard : un mot toutes les ${t.chatterbox} min`,
    votedRuleChecks: "Consignes votées",
    votedRuleChecksHint:
      "L'équipe vote si Roméo et le Droïde ont respecté leur consigne (le Bavard coche lui-même ses mots).",
    advanced: "Réglages avancés : barème des points",
    universal: "Tous les rôles",
    resetScoring: "Barème par défaut",
    save: "Enregistrer",
    saved: "Réglages enregistrés.",
    unsaved: "Modifications non enregistrées.",
    summary: (s: {
      mode: string;
      format: string;
      rounds: number;
      roles: number;
      duplicateRoles: boolean;
      voting: number;
    }) =>
      `${s.mode} · ${s.format} · ${s.rounds} manche${s.rounds > 1 ? "s" : ""} · ${s.roles} rôles actifs${s.duplicateRoles ? " · rôles en double" : ""} · vote ${Math.round(s.voting / 60)} min`,
  },
} as const;
