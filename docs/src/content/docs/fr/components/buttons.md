---
title: "Boutons"
description: "Un bouton est un composant cliquable placé sous un message. Définissez-le une fois avec un identifiant de routage et des paramètres typés, construisez-le partout où vous envoyez un message, et le clic arrive dans votre gestionnaire avec ces paramètres décodés."
sidebar:
  order: 1
---

Discord donne à un composant une seule donnée qui survit jusqu'au clic : son
`customId`, une chaîne d'au plus 100 caractères. Au lieu de coller des valeurs
dans cette chaîne puis de les redécouper, vous déclarez des paramètres typés sur
le bouton et le framework fait les deux sens pour vous.

## Un premier bouton

Un bouton a deux moitiés : la définition, qui contient le gestionnaire, et un
appel à `build()` à l'endroit où vous envoyez le message.

```ts title="features/hello/wave.button.ts"
import { defineButton, ButtonStyle } from "@ix-xs/djs-bot";

export const WaveButton = defineButton({
  id: "hello:wave",
  label: "Wave back",
  style: ButtonStyle.Success,
  run: (ctx) => ctx.reply(`${ctx.user} waves back.`),
});
```

```ts title="features/hello/hello.command.ts"
import { defineCommand, ui } from "@ix-xs/djs-bot";
import { WaveButton } from "./wave.button.js";

export default defineCommand({
  name: "hello",
  description: "Say hello",
  run: (ctx) => ctx.reply({ content: "Hello.", components: [ui.row(WaveButton.build())] }),
});
```

L'`id` est la clé de routage : quand quelqu'un clique, le framework la lit dans
le customId et appelle le `run` du bouton enregistré sous cette clé. Elle doit
rester la même tant que des messages portant le bouton existent. Choisissez donc
un nom avec espace de noms, comme `ticket:close`, et ne le renommez pas ensuite.

Les boutons vivent dans des rangées. `ui.row(...)` en regroupe jusqu'à cinq, voir
[Components V2](/components/components-v2/) pour les helpers `ui`. Les fichiers
qui se terminent par `.button.ts` sont chargés automatiquement, voir
[Structure du projet](/basics/project-layout/).

## Paramètres typés

Déclarez `params` avec les codecs `p`. `build()` exige alors ces valeurs, et
`ctx.params` vous les rend avec les mêmes types.

```ts title="features/tickets/close.button.ts"
import { defineButton, p, ButtonStyle } from "@ix-xs/djs-bot";

export const CloseTicket = defineButton({
  id: "ticket:close",
  params: { ticketId: p.string, ownerId: p.string },
  label: "Close",
  style: ButtonStyle.Danger,
  emoji: "🔒",
  run: async (ctx) => {
    // ctx.params: { ticketId: string; ownerId: string }
    if (ctx.user.id !== ctx.params.ownerId) {
      await ctx.reply.error("Not your ticket.");
      return;
    }
    await ctx.services.tickets.close(ctx.params.ticketId); // votre propre service
    await ctx.update.disable();
    await ctx.reply.success("Ticket closed 🔒", { ephemeral: true });
  },
});
```

```ts title="features/tickets/ticket.command.ts"
import { defineCommand, ui } from "@ix-xs/djs-bot";
import { CloseTicket } from "./close.button.js";

export default defineCommand({
  name: "ticket",
  description: "Open a ticket",
  run: async (ctx) => {
    const ticketId = crypto.randomUUID().slice(0, 8);
    const button = CloseTicket.build({ ticketId, ownerId: ctx.user.id });
    await ctx.reply({ content: "🎫 Ticket opened", components: [ui.row(button)] });
  },
});
```

Un paramètre manquant ou mal orthographié dans `build()` ne compile pas : les
deux moitiés ne peuvent donc pas se désynchroniser.

| Codec | Type dans `ctx.params` | Stocké sous la forme |
| --- | --- | --- |
| `p.string` | `string` | la chaîne elle-même |
| `p.number` | `number` | son texte décimal |
| `p.boolean` | `boolean` | `"1"` ou `"0"` |
| `p.oneOf("a", "b")` | `"a" \| "b"` | la chaîne elle-même |

`p.oneOf` restreint une chaîne à un ensemble fixe : un même gestionnaire peut
servir plusieurs boutons et TypeScript connaît tous les cas.

```ts title="features/requests/decide.button.ts"
import { defineButton, p, ui, ButtonStyle } from "@ix-xs/djs-bot";

export const Decide = defineButton({
  id: "request:decide",
  params: { requestId: p.string, action: p.oneOf("approve", "reject") },
  run: async (ctx) => {
    // ctx.params.action: "approve" | "reject"
    const verdict = ctx.params.action === "approve" ? "approved" : "rejected";
    await ctx.update({ content: `Request ${ctx.params.requestId} ${verdict}.`, components: [] });
  },
});

export const decisionRow = (requestId: string) =>
  ui.row(
    Decide.build({ requestId, action: "approve" }, { label: "Approve", style: ButtonStyle.Success }),
    Decide.build({ requestId, action: "reject" }, { label: "Reject", style: ButtonStyle.Danger }),
  );
```

Si une valeur absente de l'ensemble revient, elle est décodée en la première
valeur (`"approve"` ici), jamais en une chaîne inattendue.

:::caution[Les paramètres viennent du client]
Un customId transite par le client Discord de l'utilisateur et il est seulement
encodé, ni chiffré ni signé. N'importe qui peut le lire, et un client modifié
peut en envoyer un autre. N'y mettez aucun secret.

Les paramètres identifient des choses. Pour une décision qui compte, comme savoir
qui peut fermer un ticket ou qui peut bannir, vérifiez-la par rapport à ce que le
bot stocke ou à ce que Discord fournit (`ctx.user`), ou avec une
[garde](/commands/guards/). Ne décidez jamais à partir d'un paramètre comme
`isAdmin`.
:::

## Libellé, style et état

`label`, `emoji` et `style` sur la définition sont des valeurs par défaut. Le
second argument de `build()` les remplace pour un seul bouton, et c'est le seul
endroit où l'on peut le désactiver.

```ts
CloseTicket.build(
  { ticketId, ownerId: ctx.user.id },
  { label: "Close now", style: ButtonStyle.Secondary, disabled: locked },
);
```

Le style retombe sur `ButtonStyle.Primary`. Un bouton sans libellé ni emoji
affiche son `id`, car Discord refuse un bouton vide.

Un bouton qui ouvre une URL, ou qui vend l'un de vos SKU, n'a ni gestionnaire ni
customId. Construisez-les avec `ui.linkButton(label, url, emoji?)` et
`ui.premiumButton(skuId)`, décrits dans
[Components V2](/components/components-v2/).

## Répondre à un clic

Un clic est une interaction comme une commande : `ctx.reply` fonctionne comme
d'habitude et envoie un nouveau message. Le contexte d'un bouton ajoute trois
choses :

| Appel | Ce qu'il fait |
| --- | --- |
| `ctx.update(content)` | Modifie le message sur lequel se trouve le bouton. |
| `ctx.update.disable()` | Désactive tous les composants de ce message. |
| `ctx.showModal(modal)` | Ouvre une [modale](/components/modals/) comme réponse. |

[L'objet ctx](/basics/context/) les décrit en détail. Un bouton qui modifie son
propre message peut se reconstruire avec de nouveaux paramètres, et c'est ainsi
que l'état passe d'un clic au suivant :

```ts title="features/counter/counter.button.ts"
import { defineButton, p, ui } from "@ix-xs/djs-bot";

export const Counter = defineButton({
  id: "counter:add",
  params: { count: p.number },
  label: "+1",
  defer: "update",
  run: async (ctx) => {
    const count = ctx.params.count + 1;
    await ctx.update({
      content: `Clicked ${count} times.`,
      components: [ui.row(Counter.build({ count }))],
    });
  },
});
```

Lancez-le avec `Counter.build({ count: 0 })`. Les conditions préalables vont dans
`guards`, comme sur une commande : un clic rejeté reçoit une erreur éphémère et
`run` n'est pas appelé. Voir [Gardes](/commands/guards/).

Les actions qui encombreraient la rangée tiennent dans un
[menu d'actions](/components/overflow-menus/), défini de la même façon.

## Comment l'identifiant est encodé

Le customId est la clé de routage seule, ou la clé, un `$`, puis les
paramètres :

```text
ticket:close
ticket:close$WyI0MiIsIjEiXQ
```

Chaque valeur est transformée en texte par son codec, les textes sont placés dans
un tableau JSON dans l'ordre où l'objet `params` les déclare, et le tableau est
écrit en base64url. Le `$` n'apparaît ni en base64url ni dans une clé de routage
valide, donc la séparation est sans ambiguïté. C'est pour cela qu'un `id` ne peut
pas contenir `$`.

Deux conséquences sont bonnes à connaître :

- **Les noms ne sont pas stockés, les positions le sont.** Renommer un paramètre
  est sans risque. Réordonner ou supprimer un paramètre change le sens de tous
  les boutons déjà envoyés. Ajoutez les nouveaux paramètres à la fin : sur un
  ancien bouton, ils sont décodés à partir d'un texte vide, ce qui donne `""`,
  `0`, `false`, ou la première valeur d'un `p.oneOf`. Un bouton envoyé avant que
  la définition n'ait des paramètres arrive avec un `ctx.params` vide.
- **Le base64 ajoute un tiers à la longueur.** Avec la clé `ticket:close`, deux
  identifiants Discord produisent déjà 73 des 100 caractères.

Le bot écrit le customId, mais celui-ci revient dans la requête de
l'interaction, et un bouton peut survivre au code qui l'a écrit : un message
envoyé par une ancienne version du bot porte un ancien schéma `params`. Le
framework lit donc ces données comme une entrée. Elles doivent être la liste de
chaînes qu'écrit `build()`, et chaque codec vérifie sa propre valeur. Des données
qui ne sont pas une liste de chaînes, ou une valeur `p.number` qui n'est pas un
nombre fini, ne se décodent pas : l'utilisateur reçoit le message d'erreur et
l'erreur est [`DJSBOT_E021`](/api/errors/#djsbot_e021). Une liste plus courte que
le schéma, venant d'un bouton envoyé avant l'ajout d'un paramètre, se décode
toujours, les valeurs manquantes étant vides comme décrit plus haut.

### Quand 100 caractères ne suffisent pas

Stockez les données et gardez une clé courte dans le bouton :

```ts
const key = crypto.randomUUID().slice(0, 8);
await ctx.services.store.set(`draft:${key}`, draft, "15m");

const row = ui.row(Publish.build({ key }));
```

Le gestionnaire les relit avec `ctx.services.store.get(...)` et traite une valeur
absente comme un bouton expiré. Voir [Store](/data/store/).

## Référence

Chaque option, propriété et type, avec ce qu'il accepte et renvoie, est dans la référence de l'API :

- `defineButton()` : Définit un bouton.
- `ParamMap` : Table de nom de paramètre → codec, telle que passée à `defineButton`.
- `p` : Codecs de paramètres customId.
- `emoji` : Utilitaires pour les émojis personnalisés : construire le balisage, puis le relire.
- `DeferOption` : Quand et comment une interaction est acquittée à votre place.
- `ButtonDefinition` : Un bouton enregistré avec des paramètres de customId typés.
- `ButtonInput` : Entrée acceptée par `defineButton`.
- `ButtonVisualOptions` : Configuration visuelle d'un bouton construit.
- `p.oneOf()` : Construit un codec pour un paramètre qui doit être l'une des chaînes d'un ensemble fixe, de sorte que `ctx.params` soit typé comme cette union plutôt que comme une simple `string`.
- `ParamCodec` : Encode/décode un seul paramètre customId de type d'exécution connu.
- `InferParams` : Déduit l'objet `ctx.params` typé à partir d'une `ParamMap`.
- `encodeCustomId()` : Encode une clé de routage et des paramètres typés en un customId compatible avec Discord.
- `decodeCustomId()` : Décode un customId pour retrouver sa clé de routage et ses paramètres typés.
- `customIdKey()` : Extrait uniquement la clé de routage d'un customId brut, sans décoder les paramètres.

## Limites et erreurs

| Limite | Valeur |
| --- | --- |
| customId, clé et paramètres ensemble | 100 caractères, exporté sous le nom `CUSTOM_ID_MAX_LENGTH` |
| Libellé | 80 caractères |
| Boutons dans une rangée | 5 |
| Rangées dans un message | 5 |

| Code | Quand |
| --- | --- |
| [`DJSBOT_E013`](/api/errors/#djsbot_e013) | L'`id` est vide, contient `$` ou dépasse 100 caractères. Levée par `defineButton`. |
| [`DJSBOT_E011`](/api/errors/#djsbot_e011) | Deux boutons partagent un `id`. Levée au démarrage. |
| [`DJSBOT_E020`](/api/errors/#djsbot_e020) | Le customId encodé dépasse 100 caractères. Levée par `build()`, dans le gestionnaire qui envoie le message : l'erreur est visible dès la première exécution de ce code. |
| [`DJSBOT_E021`](/api/errors/#djsbot_e021) | Un clic est arrivé avec des données impossibles à décoder. `run` n'est pas appelé, et le clic est traité comme un gestionnaire qui échoue : l'utilisateur reçoit le message d'erreur et `onError` est appelé. |

Un clic dont la clé de routage ne correspond à aucun bouton enregistré est
ignoré, et non traité comme une erreur : il peut appartenir à un collecteur,
comme ceux qui se trouvent derrière
[`paginate` et `confirm`](/components/pagination/). Si l'un de vos propres boutons
ne fait rien, vérifiez que son fichier est chargé et que l'`id` n'a pas été
renommé.

## Voir aussi

- [Menus de sélection](/components/select-menus/) et [Modales](/components/modals/), qui transportent des paramètres de la même façon
- [Components V2](/components/components-v2/) pour les rangées, les boutons de lien et les mises en page
- [L'objet ctx](/basics/context/) pour `ctx.reply`, `ctx.update` et `ctx.showModal`
