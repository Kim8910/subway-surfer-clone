# Loose Bolt

<img src="public/icons/robot-192.png" width="96" alt="Loose Bolt app icon: a smiling 3D robot with a loose gold bolt, in front of a coral moon">

A 3D endless runner for phones and computers. Steer a runaway robot across three tram lines in a rainy neon city, with a security drone right behind you. It installs like an app and plays offline.

![Rolling between two rows of trams](public/screenshots/phone-run.jpg)

## How to play

| Move | Phone | Keyboard |
| --- | --- | --- |
| Change lane | Swipe left or right | Left / Right, A / D |
| Jump lime barriers | Swipe up | Up, W, Space |
| Roll under pink gates | Swipe down | Down, S |
| Pause | Pause button | P, Esc |

You get three lives a run. A head-on crash costs one. Clipping something from the side is a warning; clip again while the drone is close and that costs one too. Finish all three missions to raise your score multiplier for good.

## Run it locally

It is a static site with no build step:

```sh
npx serve public
```

Offline mode and installing need `localhost` or HTTPS.

## Deploy to Vercel

Import this repository at [vercel.com/new](https://vercel.com/new) and press Deploy. `vercel.json` already sets the output folder, so leave the build settings alone. Every push to `main` then redeploys.

## Files

| Path | What it does |
| --- | --- |
| `public/index.html` | Page, menus and styles |
| `public/js/sim.js` | Rules: speed, obstacles, collisions, missions |
| `public/js/models.js` | Voxel models and city blocks |
| `public/js/game.js` | Drawing, input, lives, menus, saving |
| `public/js/audio.js` | Music and effects, generated live |
| `public/js/pwa.js` | Install button and service worker sign-up |
| `public/sw.js` | Offline copy of the game |
| `vercel.json` | Output folder and response headers |

Page and game code update by themselves when players are online. If you replace a file in `vendor`, `fonts` or `icons`, also raise `CACHE` in `public/sw.js`. If you add a file the game needs, list it in `FILES` there.

Progress is saved in the player's browser (`localStorage`), so it stays on that device.

## Third-party parts

[three.js](https://threejs.org) (MIT), [Bungee](https://fonts.google.com/specimen/Bungee) and [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch) (SIL Open Font License). Their licences are next to the files.
