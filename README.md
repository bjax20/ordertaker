# ordertaker

**one phone. every order.**

Put everyone's drinks on one order, then show the screen to the cashier. Works offline.

## The problem

Milk tea shops like CoCo have a lot of options per drink: size, sugar level, ice level, toppings. When one person orders for a group, they have to memorize and recite every drink to the cashier, and something always gets missed ("ano ulit yung sugar mo?").

## How it works

1. **Add everyone's drinks.** Each drink gets a name and its options. Size, sugar and ice are required, so nothing gets forgotten. Sizes a drink doesn't come in are greyed out, and combinations the shop can't make (like a hot slush) are blocked. Want the same drink twice? Tap **+** next to Add.
2. **Show the cashier.** A high-contrast card in the order the cashier keys it into the till: size, drink, sugar, ice, toppings. Identical drinks are merged (`3×`). There are no names or prices on it, and the screen stays awake.

## Design decisions

| Decision | Why |
|---|---|
| One phone, no accounts | The group is standing next to you. One phone beats sending a link, and it works without signal in a mall basement. |
| Offline PWA, no backend | It costs nothing to run, can be installed from a link, and the order survives the app closing (`localStorage`, expires after 24h). |
| Sugar/ice must be chosen explicitly | Those are what people forget to say. Defaulting them to "Normal" would hide mistakes. |
| Cashier card shows no names or prices | The cashier only needs what to make. Prices vary by branch, and the till is the source of truth. |
| A quantity adds separate drinks | Three of the same drink are three lines, not one line with a count. Each can still be edited or removed on its own, and the cashier card merges them back into `3×`. |
| Menus are data files | Adding a shop means adding a JSON file under `src/stores/`, with no code changes. |

## Adding a shop or a rule

Menus live in [`src/stores/`](src/stores). Copy `coco-ph.json`, edit it, and register it in `src/stores/index.ts`.

There are two kinds of menu. Milk tea shops (`coco-ph.json`) have sizes, sugar, ice and toppings. Coffee shops (`starbucks-ph.json`, `"style": "coffee"`) have hot/iced/blended, Tall/Grande/Venti and optional extras (milk, shots, syrup, whip), and their cashier card shows the name for each cup and "for here / to go". The Starbucks file's `notes` say where its data came from.

When a cashier says "can't do that," add a rule:

```json
"rules": [{ "category": "Slush", "disallowIce": ["Warm", "Hot"] }]
```

## Development

```bash
npm install
npm run dev      # local dev server
npm test         # unit tests (order merging, pricing, menu rules)
npm run build    # production build + service worker
```

Built with Vite, React, TypeScript and `vite-plugin-pwa`.

---

Fan-made and not affiliated with any shop. Menu and prices may vary by branch.
