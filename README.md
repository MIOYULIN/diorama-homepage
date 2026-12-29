# diorama-homepage

English | [简体中文](README.zh-CN.md)

A personal homepage that is itself a Three.js 3D diorama world: a miniature
waterside city you travel through station by station, with entrances leading
to five standalone content pages (about / work / journey / notes / contact).

个人主页即一座 Three.js 3D 箱庭世界：微缩水城、站点穿行，入口通向五个独立内容页。

## Features

- Full-screen procedural 3D world (no model files, no remote textures):
  buildings, bridges, harbour and interiors are generated in code.
- Station-to-station camera travel (~1320 ms eased) plus door entrances
  into five distinct content pages.
- Low-saturation realistic materials with procedural geometry detail,
  approximate global illumination and reflections.
- Fallback chain: WebGPU lighting computation, WebGL2 rendering, then a
  static web page. Mobile gets tiered quality settings.
- All copy lives in `src/config/site.js`; accent color is the `--accent`
  variable in `src/styles.css`.

## Quick start

Requires Node.js 24 / npm.

```sh
sh local.sh npm ci          # install dependencies
sh local.sh npm run build   # build into dist/
sh local.sh npm run preview # serve at http://127.0.0.1:4173/
sh local.sh npm test        # build checks, page checks, screenshots
```

## Configuration

- Text, links and page content: `src/config/site.js`
  (placeholder persona and `example.com` addresses; replace before launch).
- Accent color: `--accent` in the first `:root` block of `src/styles.css`.
- Do not edit `dist/` by hand and do not open the root templates directly;
  always build first.

## Deployment

Upload the whole `dist/` directory to any static host, keeping the
directory layout and bundled license files. The server must serve module
scripts, WebP and WOFF2 with correct content types.

## Browser support

Modern browsers only; phones from 2021 onward. WebGPU is used when
available for lighting computation, with WebGL2 and a static page as
fallbacks.

## Limitations

- Contact form validates locally only; it does not send mail.
- Reflections are approximate (probes / static occlusion), not real-time
  ray tracing; glass has no full physical transmission.
- Verified with simulated viewports and software rendering; real-device
  frame rates may differ. Scene construction is heavy on first load in
  software-rendered environments.

## Project docs

- `AGENTS.md`: constraints and working rules for contributors/agents.
- `HANDOFF.md`: project status and known issues.

## License

AGPL-3.0-only. See [LICENSE](LICENSE). Copyright (C) 2026 MIOYULIN.

Third-party components keep their own licenses: three.js (MIT),
lucide (ISC), Noto Sans SC (SIL OFL 1.1); their license files are
included in the build output.
