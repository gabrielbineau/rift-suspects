# Règles du jeu — Rift Suspects

<!-- dev -->
> Nom de travail : **Rift Suspects** (à changer librement).
>
> Ce document est aussi affiché tel quel sur la page « Règles » du site (`/regles`). Les passages encadrés par des commentaires HTML `dev` et `/dev` ne concernent que les développeurs et n'y apparaissent pas.
<!-- /dev -->
> Jeu de déduction sociale à jouer pendant une partie de League of Legends entre amis, sur le modèle d'*Among Legends* (Solary).
> Le site sert de « maître du jeu » : il distribue les rôles secrets, envoie des consignes, recueille les stats de fin de partie, gère le vote et compte les points.

---

## 1. Principe

1. Les joueurs rejoignent un **salon** avec un code, depuis leur téléphone ou leur PC.
2. Au début de chaque manche, chaque joueur reçoit un **rôle secret**.
3. Tout le monde lance la partie de LoL.
4. Après la partie, on saisit le **résultat** et les **stats** de chaque joueur.
5. **Débat et vote** chronométrés : on débat en vocal, les stats de la partie sous les yeux, et chaque joueur essaie de deviner le **rôle de chacun de ses coéquipiers**.
6. Les rôles sont révélés et les **points** sont attribués. On enchaîne sur la manche suivante.

---

## 2. Salon et équipes

### Formats
L'hôte choisit le format à la création du salon (modifiable tant qu'on est dans le lobby) :

| Format | Description | Joueurs |
|---|---|---|
| **1 équipe** | Tous les joueurs du salon sont dans la même équipe LoL. Les autres places de la partie (alliés et adversaires) sont occupées par des **inconnus**. | 3 à 5 |
| **2 équipes** | Deux équipes du salon jouent dans la même partie, l'une contre l'autre. On peut aussi les faire jouer dans deux parties séparées. Les places restantes sont occupées par des inconnus. | 3 à 5 **par équipe**. Les deux équipes peuvent avoir des tailles différentes (ex. 5 contre 3). Total : 6 à 10. |

Exemple : à 3 amis en format 1 équipe, les 7 autres joueurs de la partie sont des inconnus. Ils n'ont aucun rôle et sont ignorés par le jeu.

### Modes de jeu
L'hôte choisit aussi, dans le lobby, le type de partie LoL jouée :

| Mode | Partie LoL |
|---|---|
| **Draft** *(par défaut)* | Faille de l'invocateur, en partie normale ou classée. |
| **ARAM** | Abîme hurlant : une seule voie, champions aléatoires. |

- Chaque mode a **sa propre liste de rôles actifs**, que l'hôte règle à part : passer d'un mode à l'autre ne perd pas les choix faits pour l'autre mode. Par défaut, les rôles d'Among Legends sont actifs dans les deux modes. Tous les rôles existent dans les deux modes, sauf le **Néophyte**, qui n'existe qu'en ARAM (il repose sur les augments).
- Les **ordres du Droïde** dépendent du mode : certains n'ont de sens qu'en Draft (balises, voies, jungle…), d'autres qu'en ARAM, et beaucoup sont communs (voir §9).
- Le mode se choisit dans le lobby pour la 1re manche, puis **à chaque nouvelle manche** : sur l'écran des résultats, l'hôte choisit Draft ou ARAM avant d'appuyer sur « Manche suivante » (le mode de la manche précédente est proposé par défaut). Le lancement est bloqué si les rôles actifs du mode choisi ne suffisent pas à remplir les équipes.
- Dans le lobby, la manche ne peut pas être lancée tant que l'hôte a des réglages modifiés mais pas enregistrés.

### Règles du lobby
- Chaque joueur choisit son équipe (A ou B) en format 2 équipes. L'hôte peut déplacer les joueurs et équilibrer automatiquement.
- On ne peut lancer la manche que si **chaque équipe compte entre 3 et 5 joueurs**.
- Pseudos uniques dans le salon, 20 caractères maximum.
- Un nouveau joueur arrive dans l'équipe la moins remplie (A en cas d'égalité). On ne peut plus rejoindre un salon complet ni une partie déjà commencée. Un joueur déjà membre du salon peut toujours y revenir (reconnexion).
- L'hôte peut expulser un joueur **uniquement dans le lobby**, jamais pendant une manche. Quitter le salon n'est possible que dans le lobby aussi.
- Si l'hôte quitte le salon (bouton « Quitter », dans le lobby), le joueur arrivé le plus tôt devient hôte. Le salon est supprimé quand le dernier joueur part.
- Un hôte qui se déconnecte (onglet fermé) **reste hôte** : son rôle ne passe pas automatiquement à quelqu'un d'autre. Si le groupe est bloqué, n'importe quel joueur peut créer un nouveau salon et les autres le rejoignent avec le nouveau code.
- Les rôles, le vote et les stats sont gérés **équipe par équipe** (voir §3, §5 et §6). Le chrono du vote et le classement sont communs à tout le salon.

---

## 3. Rôles

### Rôles d'Among Legends (activés par défaut)

| Rôle | Objectif | Ce qu'il sait / reçoit |
|---|---|---|
| **Imposteur** | Faire **perdre** son équipe sans se faire démasquer. | Rien de plus. |
| **Super-héros** | **Gagner** absolument (gros malus en cas de défaite). Il doit aussi terminer premier de son équipe en kills, en dégâts **et** en assists : chaque classement où il est premier lui rapporte un bonus, et ces bonus se cumulent (voir §7). | Rien de plus. |
| **Serpentin** | Gagner la partie tout en étant celui de son équipe qui a le **plus de morts** et qui fait le **plus de dégâts**. | Rien de plus. |
| **Droïde** | Gagner la partie tout en **obéissant aux ordres** que le site lui envoie pendant la partie (ex. « Ping 5 fois un objectif dans les 60 s »). | Reçoit des ordres en direct. |
| **Double-face** | Son camp **change à intervalle régulier** (toutes les 7 minutes par défaut, réglable par l'hôte) : en mode « allié », il doit faire gagner son équipe. En mode « imposteur », il doit la faire perdre. Il est jugé sur le mode qu'il a au **moment où la partie se termine**. | Le site lui affiche son mode actuel et le prévient à chaque changement. |
| **Roméo** | Gagner la partie, et **mourir à chaque fois que son âme sœur meurt**. | Connaît son âme sœur (un coéquipier tiré au hasard). L'âme sœur, elle, n'est pas au courant. |
| **Escroc** | **Se faire voter comme Imposteur** par un maximum de joueurs, tout en **gagnant** la partie (malus en cas de défaite). | Rien de plus. |

### Rôles maison (désactivés par défaut, l'hôte peut les activer)

| Rôle | Objectif | Ce qu'il sait / reçoit |
|---|---|---|
| **Oracle** | Gagner la partie. | Connaît le **rôle exact d'un coéquipier**, tiré au hasard parmi ceux qui ne sont pas l'Imposteur. |
| **Bavard** | Gagner la partie, en plaçant ses **mots secrets** dans le vocal sans se faire remarquer. | Reçoit un 1er mot avec son rôle, puis un **nouveau mot** à intervalle régulier pendant la partie (voir §4). En fin de partie, il coche les mots qu'il a placés. |
| **Néophyte** *(ARAM seulement)* | Gagner la partie, en choisissant **systématiquement le pire augment** proposé. | Rien de plus. |
| **Mime** | Gagner la partie, en achetant **uniquement des objets déjà construits** par un allié ou un ennemi. | Rien de plus. |
| **Voleur** | Gagner la partie tout en étant celui de son équipe qui a le **plus de kills** et qui fait le **moins de dégâts**. | Rien de plus. |
| **Bipolaire** | Gagner la partie, en **alternant** entre un comportement **extrêmement toxique** et **super good vibes** : il change de comportement dès qu'il reçoit une alerte. | Son comportement de départ, tiré au hasard, puis une **alerte** à chaque changement, à intervalle aléatoire (voir §4). Le site lui affiche son comportement actuel. |

### Distribution
- La distribution se fait **par équipe**, de façon aléatoire et **côté serveur**. Aucun client ne doit pouvoir lire le rôle d'un autre joueur avant la révélation.
- L'Imposteur est actif par défaut, mais l'hôte peut le **désactiver**. Tant qu'il est actif, chaque équipe a **exactement** son nombre d'Imposteurs : 1 par défaut, ou 2 si le réglage le demande et que l'équipe compte 5 joueurs. S'il est désactivé, la manche se joue **sans Imposteur**.
- L'**Escroc** n'existe que s'il y a un Imposteur à imiter : il ne peut être actif que si l'Imposteur l'est, et désactiver l'Imposteur désactive aussi l'Escroc.
- Les autres joueurs reçoivent chacun un rôle **différent**, tiré parmi les rôles actifs. Un même rôle ne peut pas apparaître deux fois dans une équipe, sauf l'Imposteur s'il y en a 2.
- **Option « rôles en double »** (désactivée par défaut) : chaque joueur qui n'est pas Imposteur tire son rôle au hasard parmi les rôles actifs, indépendamment des autres. Plusieurs coéquipiers peuvent alors avoir le même rôle, sans limite (toute l'équipe peut être Super-héros). Le nombre d'Imposteurs, lui, reste fixe.
- Comme il y a plus de rôles que de joueurs, tous les rôles actifs (ceux du mode choisi) ne sont **pas forcément en jeu**. C'est ce qui rend le vote intéressant.
- Si l'hôte désactive trop de rôles pour remplir une équipe, le lancement est bloqué avec un message clair. Il faut au moins *(taille de la plus grande équipe − nombre d'Imposteurs)* rôles non-Imposteur actifs, ou **1 seul** avec l'option « rôles en double ».
- L'âme sœur de Roméo et la cible de l'Oracle sont choisies **dans la même équipe**.
- Le Double-face reçoit un **mode de départ aléatoire** (allié ou imposteur).

---

## 4. Déroulé d'une manche (machine à états)

```
LOBBY → REVEAL → PLAYING → STATS → VOTING → SCORING → (REVEAL suivante ou FIN)
```

| Phase | Ce qui se passe | Qui avance la phase |
|---|---|---|
| `LOBBY` | Les joueurs rejoignent le salon et se répartissent dans les équipes. L'hôte règle le format, le mode (Draft ou ARAM), les rôles actifs de chaque mode, le nombre de manches, la durée du vote et le rythme des rôles (voir ci-dessous). | L'hôte (« Lancer ») |
| `REVEAL` | Chaque joueur **maintient appuyé** pour voir son rôle et ses infos secrètes, puis valide « J'ai vu ». | Automatique quand tous ont validé, ou l'hôte force |
| `PLAYING` | L'hôte appuie sur « Top départ » quand le chrono de LoL affiche 0:00. Le chrono du site sert de référence pour le Double-face (changement de mode à intervalle régulier) et pour les ordres du Droïde. | L'hôte (« Partie terminée ») |
| `STATS` | Saisie des infos de fin de partie (voir §5). | L'hôte valide une fois toutes les équipes complètes |
| `VOTING` | On débat en vocal pendant le vote (il n'y a pas de phase de débat à part), avec les stats de son équipe à l'écran. Chaque joueur attribue un rôle à **chacun de ses coéquipiers** (voir §6). | Automatique quand tous ont voté, ou fin du chrono commun à tout le salon (4 min par défaut, réglable jusqu'à 30 min) |
| `SCORING` | Révélation animée des rôles, des votes et des points de la manche, puis du classement général. | L'hôte (« Manche suivante » ou « Terminer ») |
| `FINISHED` | Fin de la partie : écran final, podium et distinctions (voir §8). | L'hôte (« Rejouer avec les mêmes joueurs », retour au `LOBBY`) |

« Manche suivante » n'est possible que tant que le nombre de manches réglé n'est pas atteint. « Terminer » est possible à n'importe quelle manche.

### Précisions sur `REVEAL` et `PLAYING`
- **Révélation** : la carte du rôle ne s'affiche que tant qu'on la **maintient appuyée**. Le bouton « J'ai vu » ne s'active qu'après l'avoir regardée au moins une fois. Tout le monde voit combien de joueurs ont validé, jamais leur rôle.
- **Top départ** : l'hôte ne peut appuyer qu'une seule fois par manche. Avant le top départ, aucun chrono ne tourne : le Double-face et le Bipolaire restent dans leur mode de départ.
- **Rythme des rôles** : l'hôte le règle dans le lobby, en minutes de jeu comptées depuis le top départ (de 1 à 20 min).

| Réglage | Par défaut |
|---|---|
| Écart entre deux ordres du Droïde | au hasard entre **4 et 7 min** (minimum et maximum réglables, le minimum ne peut pas dépasser le maximum ; s'ils sont égaux, l'écart est fixe) |
| Intervalle entre deux bascules du Double-face | **7 min** |
| Écart entre deux changements du Bipolaire | au hasard entre **5 et 7 min** (minimum et maximum réglables, comme pour le Droïde) |
| Intervalle entre deux mots du Bavard | **5 min** |

- **Ordres du Droïde** : ils sont planifiés côté serveur au top départ. Le **premier arrive dès le top départ** (0:00), puis un nouvel ordre à chaque écart tiré au hasard entre le minimum et le maximum, sur la première heure de jeu. Un même ordre n'est jamais envoyé deux fois dans une manche : si la banque d'ordres est épuisée (écart très court), il n'y a plus de nouvel ordre. Un ordre n'est visible par le Droïde qu'à partir de son heure d'envoi, et les ordres pas encore envoyés sont annulés quand l'hôte appuie sur « Partie terminée ».
- **Changements du Bipolaire** : ils sont planifiés côté serveur quand les rôles sont distribués, avec son comportement de départ. Le **premier arrive après un écart** tiré au hasard entre le minimum et le maximum, compté depuis le top départ (pas au top départ lui-même), puis un nouveau à chaque écart tiré au hasard, sur la première heure de jeu. Le site ne lui montre pas quand arrive le prochain : seule l'alerte le prévient.
- **Mots du Bavard** : son 1er mot est tiré avec son rôle et visible dès la révélation. Les suivants sont planifiés côté serveur au top départ : un nouveau mot à chaque intervalle (5 min de jeu par défaut), sur la première heure de jeu. Un même mot n'est jamais tiré deux fois dans une manche : si la banque est épuisée, il n'y a plus de nouveau mot. Comme pour le Droïde, un mot n'est visible qu'à partir de son heure d'envoi, et les mots pas encore envoyés sont annulés quand l'hôte appuie sur « Partie terminée ». Le Bavard garde la liste de tous ses mots sur sa carte.
- **Alertes secrètes** : à chaque bascule du Double-face, à chaque changement du Bipolaire, à chaque nouvel ordre du Droïde et à chaque nouveau mot du Bavard, le téléphone vibre (si l'appareil le permet, ce qui n'est pas le cas de l'iPhone), joue un **son court et neutre** et affiche un message **neutre** (« Nouvelle info secrète »). Le contenu ne s'affiche qu'en maintenant la carte appuyée, pour qu'un voisin ne devine pas le rôle. Le son suit le volume réglé et ne joue que si les sons du site sont activés. Chaque joueur peut couper le son des alertes secrètes à part (bouton son de l'en-tête), par exemple si son micro risque de le capter dans le vocal.

---

## 5. Infos de fin de partie (phase `STATS`)

Ces infos servent à calculer les points du Super-héros, du Serpentin, du Voleur, du Double-face et du Bavard.

### Par équipe
- **Résultat** : Victoire ou Défaite. En format 2 équipes, une option « même partie » remplit automatiquement le résultat inverse pour l'autre équipe.
- **Durée de la partie** (mm:ss, lue sur l'écran de fin de LoL). Elle sert à déterminer le mode final du Double-face. Le chrono du site pré-remplit la valeur, qu'on peut corriger.

### Par joueur
Chaque joueur saisit **ses propres stats** depuis l'écran de fin de LoL :
- **Kills**, **Morts**, **Assists** (entiers ≥ 0)
- **Dégâts infligés aux champions** (entier ≥ 0)

L'hôte voit toutes les saisies, peut les corriger et valide.

### Validation
- L'hôte ne peut valider que lorsque **chaque équipe** a un résultat et une durée.
- Les stats d'un joueur qui n'a rien saisi comptent comme **0 partout** (kills, morts, assists, dégâts). L'hôte est prévenu avant de valider et peut les saisir à sa place.
- La durée est pré-remplie au moment où l'hôte appuie sur « Partie terminée » : temps écoulé depuis le « Top départ ». Sans top départ, l'hôte la saisit.

### Calcul des « premiers »
- Les classements (**plus de kills**, **plus d'assists**, **plus de morts**, **plus de dégâts**) se font **à l'intérieur de chaque équipe du salon**, entre joueurs du salon uniquement. Les inconnus sont ignorés.
- En cas d'**égalité**, tous les joueurs à égalité sont considérés comme premiers, y compris quand tout le monde est à 0.
- Le Voleur est aussi classé sur le **moins de dégâts**, avec les mêmes règles : à l'intérieur de son équipe, et en cas d'égalité tous les joueurs à égalité sont considérés comme les derniers. Un joueur qui n'a rien saisi compte 0 dégât (voir *Validation*).

### Mode final du Double-face
`mode_final = mode_départ` inversé `floor(durée / intervalle)` fois, l'intervalle étant celui réglé par l'hôte (7 min par défaut).
Exemple : départ « allié », partie de 30:12 → 4 changements → fin en mode « allié ».

---

## 6. Vote

- Le vote se fait **à l'intérieur de son équipe** : chaque joueur voit la liste de ses coéquipiers du salon (pas lui-même).
- Pour **chaque** coéquipier, il choisit le rôle qu'il pense être le sien, parmi **tous les rôles actifs de la partie** (ceux du mode choisi), même ceux qui ne sont peut-être pas en jeu.
- On peut donner le même rôle à plusieurs coéquipiers.
- Le vote n'est validé que si **tous** les coéquipiers ont reçu un rôle. Une fois confirmé, il est verrouillé.
- Pendant le vote, on voit seulement **qui a fini de voter**, jamais le contenu des votes.
- À la révélation (`SCORING`), on affiche pour chaque joueur les rôles que les autres lui ont attribués.
- Le chrono du vote repose sur l'heure de fin enregistrée par le serveur. À la fin du chrono, la phase avance d'elle-même (n'importe quel client connecté le signale, le serveur vérifie l'heure).
- **Vote absent** : si le chrono se termine avant qu'un joueur ait validé son vote, son vote est **neutre**. Il ne gagne ni ne perd de points de vote, et il compte comme n'ayant **pas découvert** le rôle de ses coéquipiers et ne les ayant **pas désignés Imposteur**.

**Définitions** utilisées dans le barème :
- Un **vote correct** : le rôle attribué à un coéquipier est son vrai rôle.
- Un joueur **a découvert ton rôle** : il t'a attribué ton vrai rôle.
- Un joueur **a voté « Imposteur » contre toi** : il t'a attribué le rôle Imposteur.

---

## 7. Points

Barème repris d'Among Legends. Toutes les valeurs sont configurables dans les réglages avancés du salon.

### Règles universelles (tous les rôles)

| Condition | Points |
|---|---|
| Par vote correct (rôle d'un coéquipier bien deviné) | **+1** |
| Par vote incorrect | **−1** |
| Par coéquipier qui a **découvert** ton rôle | **−1** (sauf le Super-héros : aucun malus s'il est découvert) |
| Par coéquipier qui n'a **pas découvert** ton rôle | **+1** |

### Règles par rôle (s'ajoutent aux règles universelles)

| Rôle | Victoire | Défaite | Bonus |
|---|---|---|---|
| **Imposteur** | **−3** | **+2** | +1 par coéquipier qui ne l'a **pas** désigné Imposteur. Ce bonus s'ajoute au +1 universel. |
| **Super-héros** | **+2** | **−3** | +1 plus de dégâts · +1 plus d'assists · +1 plus de kills. Pas de malus s'il est découvert. |
| **Serpentin** | **+2** | **−2** | +1 plus de dégâts · +1 plus de morts |
| **Double-face** | — | — | **+2** si « bon timing » : mode final « allié » et victoire, **ou** mode final « imposteur » et défaite. Sinon 0. |
| **Roméo** | **+2** | **−2** | +1 consigne respectée (considérée comme toujours acquise) |
| **Droïde** | **+2** | **−2** | +1 consigne respectée (considérée comme toujours acquise) |
| **Escroc** | **+2** | **−3** | +1 par coéquipier qui l'a désigné Imposteur |
| **Oracle** *(maison)* | **+2** | **−2** | — |
| **Néophyte** *(maison, ARAM)* | **+2** | **−2** | — |
| **Mime** *(maison)* | **+2** | **−2** | — |
| **Voleur** *(maison)* | **+2** | **−2** | +1 plus de kills · +1 moins de dégâts |
| **Bipolaire** *(maison)* | **+2** | **−2** | — |
| **Bavard** *(maison)* | **+2** | **−2** | Selon la part de mots placés, **s'il n'a été repéré par personne** (voir ci-dessous) : **−2** moins de 25 % · **−1** de 25 % à moins de 50 % · **+1** de 50 % à 75 % · **+2** plus de 75 % |

> **Mots du Bavard** : pendant la saisie des stats, le Bavard coche, sur son écran, les mots qu'il a vraiment placés dans le vocal (déclaratif). Un mot non coché compte comme non dit. La part de mots placés est *mots cochés / mots reçus pendant la partie*, son 1er mot compris. S'il a été **repéré**, c'est-à-dire si au moins un coéquipier lui a attribué le rôle Bavard, il n'a ni bonus ni malus de mots (un vote absent ne compte pas comme repéré) ; ses points de victoire ou de défaite et les règles universelles s'appliquent toujours. Exemple : 3 mots placés sur 4 reçus (75 %), personne ne l'a repéré → **+1**.

> Option du salon, désactivée par défaut : pour le Roméo et le Droïde, la consigne n'est plus considérée comme acquise d'office. L'équipe vote « a-t-il respecté sa consigne ? » (oui/non) à la majorité. Seuls ses coéquipiers votent, pas le joueur concerné. La consigne est acquise si les « oui » sont **au moins aussi nombreux** que les « non » (égalité = acquise). Si personne ne vote, elle est acquise.
>
> Pour ne révéler aucun rôle pendant le vote, la question « a-t-il respecté sa consigne ? » n'apparaît que lorsqu'on attribue à un coéquipier le rôle Roméo ou Droïde, et la réponse est alors obligatoire. Seules comptent les réponses des coéquipiers qui ont deviné le **vrai** rôle du joueur : une réponse sur un coéquipier désigné Droïde alors qu'il est Roméo est ignorée.

<!-- dev -->
> La logique de calcul vit dans un **module pur** (`src/lib/game/scoring.ts`). Elle doit être couverte à 100 % par les tests unitaires, avec au moins un test par ligne des tableaux ci-dessus.
<!-- /dev -->

### Exemple de calcul
Équipe de 4 : Anna (Imposteur), Bilal (Super-héros), Chloé (Escroc), Dylan (Serpentin). L'équipe **perd**.
- Anna est désignée Imposteur par Bilal seulement. Chloé et Dylan lui ont attribué d'autres rôles.
- Anna a deviné 1 rôle juste sur 3.

Points d'Anna :
- Votes : +1 − 2 = −1
- Découverte : −1 (Bilal) +2 (Chloé, Dylan) = +1
- Défaite : +2
- Bonus « pas désignée Imposteur » : +2

**Total : +4**

---

## 8. Fin de partie (phase `FINISHED`)

### Écran final
- **Podium** : les joueurs classés 1ᵉʳ, 2ᵉ et 3ᵉ au classement général (total des points de toutes les manches, tout le salon confondu). Les égalités partagent la même place : il peut donc y avoir plus de 3 joueurs sur le podium.
- **Historique** : pour chaque joueur, son rôle et ses points à chaque manche.
- **Distinctions**, calculées sur toutes les manches de la partie :

| Distinction | Gagnant |
|---|---|
| **Meilleur détective** | Le plus de votes corrects. |
| **Imposteur le plus discret** | Parmi les joueurs qui ont été Imposteur, la plus grande **part** des votes reçus en tant qu'Imposteur qui ne le désignaient pas Imposteur. À part égale, celui qui a trompé le plus de coéquipiers. |
| **Le plus soupçonné** | Le plus de votes « Imposteur » reçus, quel que soit son vrai rôle. |
| **Livre ouvert** | Celui dont le vrai rôle a été découvert le plus souvent. |

- Un vote absent ne compte pour aucune distinction.
- En cas d'égalité, tous les joueurs à égalité reçoivent la distinction.
- Une distinction que personne ne mérite (aucun vote correct, aucun Imposteur qui a trompé quelqu'un…) n'est pas affichée.

### Rejouer
- L'hôte peut **rejouer avec les mêmes joueurs** : le salon revient au `LOBBY` avec les mêmes joueurs, **les mêmes équipes** et les mêmes réglages (modifiables). Les points et l'historique de la partie précédente sont effacés, et la manche 1 recommence au prochain « Lancer ».
- Comme dans tout lobby, de nouveaux joueurs peuvent alors rejoindre et les joueurs peuvent quitter le salon.

### Salons inactifs
- Un salon sans activité depuis **plus de 24 h** (aucun changement de phase ou de réglage, aucun joueur arrivé) est supprimé automatiquement, avec toutes ses manches. La vérification tourne toutes les heures côté base de données.

---

## 9. Banque de contenus

- **Ordres du Droïde** : classés par difficulté, et rattachés à un ou deux modes de jeu. Le Droïde ne reçoit que des ordres du mode choisi, sans doublon dans une même manche. Chaque mode a assez d'ordres pour une heure de jeu au rythme par défaut.
  - **Draft seulement** (balises, voies, jungle, objectifs, retour à la base…) : « Achète une Pink Ward et pose-la dans les 2 prochaines minutes. », « Va voir une autre lane pendant 30 secondes. »
  - **ARAM seulement** (boule de neige, packs de soin, une seule voie…) : « Ramasse le prochain pack de soin de ton côté du pont, même si tu as toute ta vie. »
  - **Les deux modes** : « Dis "gg" dans le chat de toutes les équipes à ton prochain kill. »
- **Mots secrets du Bavard** : au moins 60 mots du quotidien, sans lien avec LoL, pour que ce soit drôle à placer (« aubergine », « parapluie »…). Ils servent aussi aux nouveaux mots envoyés pendant la partie : avec un intervalle de 5 min, une heure de jeu en demande 13.

<!-- dev -->
Fichiers : `src/lib/game/content/orders.ts` et `src/lib/game/content/words.ts`.
<!-- /dev -->

---

## 10. Ce que le jeu n'est PAS

- Pas un client LoL et pas une intégration à la partie : tout est déclaratif (résultat et stats saisis à la main).
- Aucun asset Riot (splash arts, logos, sons) et aucun visuel de Solary ni d'Among Legends (logo, images, charte graphique). Les **mécaniques et les noms de rôles** viennent d'Among Legends, mais les textes et l'identité visuelle du site sont originaux.
