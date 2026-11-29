<div align="center">

# Kinetik

**Free, open source React components with smooth micro-interactions.**<br>
Built with Tailwind CSS and Motion. Copy the code into your project and make it yours.

<sub>Copy. Paste. Customize. Ship.</sub>

<br>

[![Docs](https://img.shields.io/badge/docs-kinetikui.singhgourav.site-000000?style=flat-square)](https://kinetikui.singhgourav.site)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](./LICENSE)
[![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Motion](https://img.shields.io/badge/Motion-12-black?style=flat-square&logo=framer&logoColor=white)](https://motion.dev)
[![Sponsor](https://img.shields.io/badge/sponsor-%E2%9D%A4-ea4aaa?style=flat-square)](https://github.com/sponsors/GOURAVSINGH19)

[![GitHub stars](https://img.shields.io/github/stars/GOURAVSINGH19/kinetik-free?style=social)](https://github.com/GOURAVSINGH19/kinetik-free/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/GOURAVSINGH19/kinetik-free?style=social)](https://github.com/GOURAVSINGH19/kinetik-free/forks)
[![GitHub issues](https://img.shields.io/github/issues/GOURAVSINGH19/kinetik-free?style=social)](https://github.com/GOURAVSINGH19/kinetik-free/issues)

[**Docs**](https://kinetikui.singhgourav.site) &nbsp;·&nbsp;
[**Preview**](#-preview) &nbsp;·&nbsp;
[**Components**](#-components) &nbsp;·&nbsp;
[**Install**](#-install) &nbsp;·&nbsp;
[**Requirements**](#%EF%B8%8F-requirements) &nbsp;·&nbsp;
[**Contributing**](#-contributing) &nbsp;·&nbsp;
[**License**](#-license)

</div>

---

Kinetik is a collection of animated React components for AI apps, dashboards and landing pages. It is not
an npm package: every component is source code that lands in your app, so you can change anything and
there is no dependency to keep updated. Install one with a single [shadcn CLI](https://ui.shadcn.com/docs/cli)
command, or copy the files by hand.

```bash
npx shadcn@latest add https://kinetikui.singhgourav.site/r/segmented-nav.json
```

> [!NOTE]
> This repo is the **free** edition, MIT licensed. A few larger components are part of
> [**Kinetik Pro**](#kinetik-pro) and are not in this repo.

## ✨ Why Kinetik

- **Motion that feels right.** Springs are tuned so things settle quickly without wobble, and labels are
  measured so pills and highlights animate between real sizes, never to `auto`.
- **Yours to change.** Plain React, Tailwind and Motion files in your codebase. No provider, no theme
  config, no lock-in.
- **Built for AI interfaces.** Prompt boxes, model pickers, streaming replies, citations, tool calls and
  voice input, ready to wire to your model.
- **Light and dark.** Components use `--ui-*` design tokens, so both themes work out of the box.
- **Typed.** Components and props are written in TypeScript.

---

## 👀 Preview

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/previews/prompt-input-dark.png">
        <img alt="Prompt Input: an AI prompt box with a glowing border" src="public/previews/prompt-input-light.png">
      </picture>
      <p align="center"><a href="https://kinetikui.singhgourav.site/docs/components/prompt-input"><b>Prompt Input</b></a></p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/previews/model-selector-dark.png">
        <img alt="Model Selector: a compact model picker for AI apps" src="public/previews/model-selector-light.png">
      </picture>
      <p align="center"><a href="https://kinetikui.singhgourav.site/docs/components/model-selector"><b>Model Selector</b></a></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/previews/file-attachment-dark.png">
        <img alt="File Attachment: upload previews with a progress ring" src="public/previews/file-attachment-light.png">
      </picture>
      <p align="center"><a href="https://kinetikui.singhgourav.site/docs/components/file-attachment"><b>File Attachment</b></a></p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/previews/organic-growth-dark.png">
        <img alt="Organic Growth: vines and flowers growing around an element" src="public/previews/organic-growth-light.png">
      </picture>
      <p align="center"><a href="https://kinetikui.singhgourav.site/docs/components/organic-growth"><b>Organic Growth</b></a></p>
    </td>
  </tr>
</table>

<details>
<summary><b>The docs site</b></summary>
<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/docs-dark.png">
  <img alt="The Kinetik docs page for Segmented Navigation, with the sidebar, a live preview and its controls" src=".github/assets/docs-light.png">
</picture>

</details>

---

## 🧩 Components

Every component has a live preview, its props and a copy-ready install command on the
[docs site](https://kinetikui.singhgourav.site).

### AI interface

| Component | What it does |
| --- | --- |
| [Prompt Input](https://kinetikui.singhgourav.site/docs/components/prompt-input) | An AI prompt box that grows open on focus, with a glowing border, a + menu, model picker, attachments, voice input and run / stop |
| [Quick Chat](https://kinetikui.singhgourav.site/docs/components/quick-chat) | A ready-made chat panel that floats, docks, fills the page or shrinks to a bar, with history and streaming replies |
| [Model Selector](https://kinetikui.singhgourav.site/docs/components/model-selector) | A compact model picker with glyphs, badges, a sliding highlight and an optional extended-thinking switch |
| [Streaming Message](https://kinetikui.singhgourav.site/docs/components/streaming-message) | A reply that writes itself out as tokens arrive, with a blinking caret and markdown that renders mid-stream |
| [Citation](https://kinetikui.singhgourav.site/docs/components/citation) | Numbered source chips. Hover one to see where a claim came from |
| [Tool Calls](https://kinetikui.singhgourav.site/docs/components/tool-calls) | A "3 tools used" line that expands into each step the agent took and its status |
| [Confidence Badge](https://kinetikui.singhgourav.site/docs/components/confidence-badge) | A small pill with a signal meter showing how much to trust an answer |
| [Mention Input](https://kinetikui.singhgourav.site/docs/components/mention-input) | A text box where typing @ lists people and agents to tag |
| [Dictation](https://kinetikui.singhgourav.site/docs/components/dictation) | A mic button that types what people say |
| [File Attachment](https://kinetikui.singhgourav.site/docs/components/file-attachment) | Upload previews with a springy progress ring, cancel, retry and remove |

### Navigation and search

| Component | What it does |
| --- | --- |
| [Segmented Navigation](https://kinetikui.singhgourav.site/docs/components/segmented-nav) | Slim ticks that open into a labeled pill under the cursor, with neighbors swelling like a dock |
| [Sliding Tabs](https://kinetikui.singhgourav.site/docs/components/sliding-tabs) | Pill tabs whose label color is clipped to a sliding pill |
| [Menubar](https://kinetikui.singhgourav.site/docs/components/menubar) | An app-style menubar with menus that scale out of their trigger and a gliding highlight |
| [Command Palette](https://kinetikui.singhgourav.site/docs/components/command-palette) | A ⌘K search with a rotating placeholder, results that blur in and a filter menu |
| [Gooey Search](https://kinetikui.singhgourav.site/docs/components/goo-search) | A command search whose results melt out of the input, with full keyboard control |

### Data and display

| Component | What it does |
| --- | --- |
| [Data Table](https://kinetikui.singhgourav.site/docs/components/data-table) | Tabs, search, filters, selection, sorting, pagination, pinned columns and loading, empty and error states |
| [Bar Chart](https://kinetikui.singhgourav.site/docs/components/glitter-bar-chart) | A grouped or stacked bar chart made of glowing, twinkling dots |
| [Button](https://kinetikui.singhgourav.site/docs/components/button) | Pill buttons with depth, plus an optional flicker grid that follows the cursor |

### Effects and delight

| Component | What it does |
| --- | --- |
| [Organic Growth](https://kinetikui.singhgourav.site/docs/components/organic-growth) | Vines, leaves and flowers grow out of any element's edges on hover or focus |
| [Scramble Text](https://kinetikui.singhgourav.site/docs/components/scramble-text) | Letters near the pointer flicker into symbols, then glide back into place |
| [Click Spark](https://kinetikui.singhgourav.site/docs/components/click-spark) | Short strokes burst out from wherever you click |
| [Folder](https://kinetikui.singhgourav.site/docs/components/folder) | A folder whose papers rise and fan out as the flap tilts open |
| [Tape Deck](https://kinetikui.singhgourav.site/docs/components/tape-deck) | A 3D shelf of cassette tapes. Click one to pull it out and play a beat |

**Primitives** used by the components above, also free to use on their own: Accordion, Alert, Aspect
Ratio, Badge, Collapsible, Dropdown, Popover, Popover Menu, Scroll Area, Separator and Tabs.

### Kinetik Pro

Not in this repo. Live previews are on the [docs site](https://kinetikui.singhgourav.site); the source
comes with Kinetik Pro.

| Component | What it is |
| --- | --- |
| Column Layout | Switch between a tilted 3D stack and a sideways row, with cards easing into place |
| Koi Pond | A tiny living koi pond in WebGL with a dithered pixel finish |
| Particle Dissolve | Break any element into drifting dust when it is deleted or dismissed |
| Particle Orb | A GPU-simulated sphere of glowing dust that scatters under the cursor |

---

## 📦 Install

<details open>
<summary><b>With the shadcn CLI</b> &nbsp;<sub>recommended</sub></summary>
<br>

Copy the install command from the component's docs page and run it in your project:

```bash
npx shadcn@latest add https://kinetikui.singhgourav.site/r/sliding-tabs.json
```

It writes the files to the right path, installs the npm packages, pulls in the Kinetik components it builds
on, and adds the design tokens to your global CSS. Your project needs a `components.json`; if it has none,
run `npx shadcn@latest init` first.

To use short names, add Kinetik once as a registry:

```bash
npx shadcn@latest registry add @kinetik=https://kinetikui.singhgourav.site/r/{name}.json
npx shadcn@latest add @kinetik/segmented-nav
```

</details>

<details>
<summary><b>By hand</b></summary>
<br>

1. Install the packages the component needs (for example `npm install framer-motion lucide-react`).
2. Copy `lib/utils.ts` (the `cn()` helper) if you don't have it, and `styles/tokens.css` if the component
   uses design tokens.
3. Copy the component into your project:
   - **Small components** are one file, e.g. `components/segmented-nav.tsx`.
   - **Larger components** are a folder, e.g. `components/menubar/`. Copy every file in it; the folder's
     `index.tsx` lets you import it by the folder name.
4. Check the imports. Components import from `@/lib/utils` and `@/components/...`, so your project needs
   the `@/` path alias (most Next.js and Vite setups have it).

```tsx
import { SegmentedNav } from "@/components/segmented-nav"
```

</details>

---

## ⚙️ Requirements

| Requirement | Version | Why |
| --- | --- | --- |
| [React](https://react.dev) | 19 | Some components take `ref` as a regular prop |
| [Tailwind CSS](https://tailwindcss.com) | v4 | All styling, through the design tokens |
| [TypeScript](https://www.typescriptlang.org) | Recommended | Components and props are fully typed |
| `clsx` + `tailwind-merge` | Any recent | The `cn()` helper every component uses |

Some components also use [Motion](https://motion.dev) (`framer-motion` v12), [Lucide](https://lucide.dev)
icons, [Hugeicons](https://hugeicons.com), Radix UI primitives and [border-beam](https://www.npmjs.com/package/border-beam).
The shadcn CLI installs these for you.

---

## 🗂️ Repository

| Path | What it is |
| --- | --- |
| `components/` | Every free component. Small ones are a single file, larger ones a folder |
| `lib/utils.ts` | The `cn()` class-merge helper |
| `styles/tokens.css` | Design tokens (colors, radii, shadows) as `--ui-*` CSS variables |
| `public/previews/` | Light and dark screenshots used in this README |

There is no build step and no `package.json`. The docs site and shadcn registry are built from the main
Kinetik source, and merged changes here are carried over to them.

---

## 🤝 Contributing

Bug reports, fixes and ideas are all welcome.

- **Found a bug?** [Open a bug report](https://github.com/GOURAVSINGH19/kinetik-free/issues/new/choose)
  with what you expected, what happened and how to reproduce it.
- **Want to fix something?** Read [CONTRIBUTING.md](./CONTRIBUTING.md) for how to set up a playground, the
  code conventions and how to send a pull request.
- **Have an idea for a component?** Open an issue first so we can talk it through before you build it.

This project follows the [Contributor Covenant Code of Conduct](./CODE_OF_CONDUCT.md).

---

## 💖 Support

If Kinetik saves you time, a ⭐ on the repo helps more people find it.
You can also [sponsor the project on GitHub](https://github.com/sponsors/GOURAVSINGH19). Components stay
free either way.

<a href="https://star-history.com/#GOURAVSINGH19/kinetik-free&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=GOURAVSINGH19/kinetik-free&type=Date&theme=dark" />
    <img alt="Star history chart for kinetik-free" src="https://api.star-history.com/svg?repos=GOURAVSINGH19/kinetik-free&type=Date" />
  </picture>
</a>

---

## 📄 License

[MIT](./LICENSE) for everything in this repo, for personal and commercial use. Kinetik Pro components are
not in this repo and are licensed separately under the
[Kinetik Pro License](https://kinetikui.singhgourav.site/licence).

<p align="center">
  Built by <a href="https://github.com/GOURAVSINGH19">Gourav Singh</a>
</p>
