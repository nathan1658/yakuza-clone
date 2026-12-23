# 古惑仔：銅鑼灣之龍 · The Dragon of Causeway Bay

A 3D action RPG in the browser. Hong Kong, the 1990s, rain on the neon. You are 陳浩南 of Hung Hing, and somebody in your own circle has sold you out.

Everything you see and hear is made in code: characters, streets, signs, music and sound effects. There are no asset files. All people and events are fictitious.

![Title screen](docs/screenshots/title.jpg)

| | |
|---|---|
| ![Percy Street](docs/screenshots/street.jpg) | ![A fight in the back alley](docs/screenshots/fight.jpg) |
| ![A heat action](docs/screenshots/heat-action.jpg) | ![Report card after a fight](docs/screenshots/report.jpg) |
| ![鬼仔輝 at the water](docs/screenshots/mole.jpg) | ![烏鴉 in the plaza](docs/screenshots/crow.jpg) |
| ![The last blow, on a button prompt](docs/screenshots/finisher.jpg) | ![Karaoke](docs/screenshots/karaoke.jpg) |
| ![Skills](docs/screenshots/skills.jpg) | ![Map](docs/screenshots/map.jpg) |
| ![A delivery against the clock](docs/screenshots/delivery.jpg) | ![波子 comes home](docs/screenshots/cat.jpg) |
| ![骰王明's table](docs/screenshots/dice.jpg) | ![A junk through the viewfinder](docs/screenshots/photo.jpg) |
| ![The ring on the promenade](docs/screenshots/ring.jpg) | ![鐵膝阿泰](docs/screenshots/champion.jpg) |
| ![Settings](docs/screenshots/settings.jpg) | ![Touch controls](docs/screenshots/touch.jpg) |

## Play

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. Works with keyboard and mouse, a gamepad, or touch.

| | Keyboard | Gamepad |
|---|---|---|
| Move / camera / sprint | WASD / mouse / Shift | sticks / LT |
| Light / heavy attack | J or left click / K or right click | X / Y |
| Guard, parry when pressed just in time | L | LB |
| Dodge / grab | Space / G | A / B |
| Heat action | F | RT |
| Lock on / next target | Q / Tab | RB / right stick |
| Fighting style | C, or 1 2 3 | D-pad |
| Talk, pick up | E | A |
| Map / items / pause | M / I / Esc | Back / – / Start |

Difficulty, camera, picture quality, volume and vibration are under 設定 on the title screen and in the pause menu.

## What's in it

- **Four chapters**, from a brawl behind 波斯富街 to 烏鴉 in front of Sogo, with a choice in chapter 3 that the ending remembers.
- **Three fighting styles**: 街頭 from the start, 詠春 from an old fisherman, 洪拳 from the lady at the fishball stall.
- **Fourteen heat actions**, picked by the situation: a stool in your hand, a wall behind him, a drawn knife, 山雞 at your side.
- **Parries, combos, ranks and skills**: every fight gets a report card and experience to spend.
- **Eleven substories (支線任務)**, most with a game of their own: a milk tea run against the clock, a cat who won't be chased, a husband to tail, a crooked dice table, three pictures for a photographer who can't walk, a karaoke song, a boxing ring on the waterfront with a Muay Thai champion in it.
- **A street to live in**: shops, taxis, trams, stray cats, and 東星 round the next corner.

## Develop

```bash
npm test
```

```bash
npm run build
```

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the module map, the rules, and how to run the playtest bot, which plays whole chapters in a headless browser.
