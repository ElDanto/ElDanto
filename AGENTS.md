# ElDanto CV

Nuxt 4 CV site. CMS: Clarity (GROQ). UI: Nuxt UI + Tailwind v4. Package manager: pnpm.

Checks that must stay at zero errors and zero warnings: `pnpm lint` (stylelint + eslint) and `pnpm typecheck` (vue-tsc).

## Structure

```
app/
├── components/
│   ├── admin/       # /admin: Login, Users, Content (CMS in a frame), Requests (board)
│   ├── assistant/   # AI chat: Assistant (modal), AssistantButton, one component per tool block
│   ├── common/      # reusable, no business logic: Json, Method, Answer, Row, Modal, Image, Video, Contact
│   ├── experience/  # Experience, ExperienceItem
│   ├── gallery/     # Gallery (modal), GalleryPreview, GalleryThumbnails
│   ├── layout/      # Header, Footer, Section, Seo, Vitals
│   ├── profile/     # Profile (first screen)
│   ├── skills/      # Skills
│   ├── project/     # blocks of the project page: Readme, About, Screenshots
│   ├── projects/    # Projects, Prompt (typed filter), Output (tags), Grid, Deck, Item
│   └── og/          # OG image templates (names required by nuxt-og-image)
├── lib/             # plain modules, not auto-imported (json: highlighted lines, cuts: corners, ornament, og: image colors)
├── pages/           # route components live here, not in components/
└── stores/<name>/{const,store,types,index}.ts   # cms, assistant, projects, skills
server/
├── api/ routes/ plugins/
└── utils/           # use* factories
deploy/
├── docker-compose.yaml
├── flow.yaml        # optional board of assistant requests
├── Dockerfile
└── config/searxng.yml
```

Folders are site entities, not component types. File names are short, ideally one word, prefixed by the folder: `projects/ProjectsGrid.vue`.

## Components

`<script setup lang="ts">`, declarations in this order: imports and types, props/emits/models, composables and stores, template refs, data, state, methods, computed, init (watchers, hooks).

- Type everything with generics: `defineProps<{…}>()` (with `withDefaults` when needed), `defineEmits<{…}>()`, `defineModel<T>()`. Every `ref`, `computed`, `useTemplateRef`, `useAsyncData`, `useState` has an explicit type argument. Never runtime `PropType` props.
- UI state lives in one `const state = ref<{…}>()`. Flags and strings are optional and start absent: `ref<{ open?: boolean }>({})`, never `false`/`''`; switching off sets `undefined`. Numbers with real meaning (index, scale) are explicit.
- Methods live in `const methods = {…}`, nested by meaning (`methods.zoom.at()`). A single method may be a named function.
- A computed used once belongs in the template, not in setup.
- The only empty value is `undefined`. CMS `null` is converted in the store.
- `await` directly in `<script setup>` when data is needed for render. `onMounted` only for DOM work.
- No `<style>` blocks. Tailwind classes only; repeated patterns are `@utility` in `assets/css/theme.css`.
- No arbitrary values (`text-[15px]`, `grid-cols-[…]`, `[--x:y]`, `text-(--var)`). Use the theme scale or a theme token from `assets/css/theme.css` (colors `page|panel|inner|chip|hover|accent|key|string|number`, `max-w-page`, `grid-cols-hero|row|viewer`, `grid-rows-answer|open|closed`, `auto-rows-tile`, the `split:` breakpoint). Selector-based styling is an `@utility` there (`cut`, `corner*`, `json`, `sign`, `link`, `tile`), markdown is `.md` / `.md-compact`. Any arbitrary value that is truly required must be approved by the owner first.
- No non-canonical Tailwind classes (IntelliSense `suggestCanonicalClasses` must be clean).
- No "super components": split anything that renders several unrelated things.
- No workarounds stacked on top of a component. If a component lacks a feature, extend it (add a slot, prop or token) instead of wrapping it.
- Comments only where the code is genuinely unclear.

## Design

- The CV is an API explorer: a block is a request with its JSON response. Keys are English, values are plain language from the CMS. `lib/json.ts` prints the lines for the site, the OG image and the README image.
- A block has at most one cut corner and neighbours are never cut on the same side: `lib/cuts.ts` assigns `data-cut` in page order. A nested button is cut on the same corner as its block and keeps equal gaps to the edges.
- No outlines. Blocks differ from the page by fill only. JSON does not react to hover, expandable rows do.
- The asanoha ornament covers the whole background and stays barely visible.
- JetBrains Mono everywhere. Outside the browser use `public/fonts` (CV Mono); it has no arrows, use icons for them.
- Motion answers an action: .3–.45s with `cubic-bezier(.2, 0, 0, 1)`, off under reduced motion.

## Data

Shared UI state of several sibling components lives in a stateful store (`stores/projects` holds the tag filter for `ProjectsPrompt`, `ProjectsOutput` and `ProjectsGrid`).

Components never write GROQ. Every query is a named method of `useCmsStore()` (`profile()`, `experience()`, `projects()`, `readme(id)` …); the store's `query` is private. Each block calls its own method; pages only compose blocks.

The screen stands still during a page transition, so `middleware/warm.global.ts` asks for the data of a page before it. A new block on a page adds its query there.

`stores/cms/cache.ts` makes that cheap: `useAsyncData` keyed by query + params (SSR payload hydrates the client), an instance cache with fresh/stale windows, in-flight dedupe, and batching of queries from the same tick into one GROQ object (`{ "q0": (…), "q1": (…) }`, shared params kept, conflicting ones renamed, split by URL length, a broken query fails alone).

## Server

`server/utils` exports factories only: `const thing = useThing(init); thing.method()`. Anything that is not a factory is not named `use*`.

Configuration comes from `useRuntimeConfig()` only. Defaults live in `nuxt.config.ts`; public values are overridden with `NUXT_PUBLIC_*`, private ones with `NUXT_*`. Dev-only defaults go under `$development`. Never read `process.env` for app settings.

## Deploy

`deploy/docker-compose.yaml` runs app, clarity, postgres and searxng. Secrets come from `deploy/.env` (not committed). `NUXT_PUBLIC_ASSISTANT` turns the AI chat on, off by default. `NUXT_PUBLIC_ASSISTANT_REQUESTS` lets the chat take messages for the owner, off by default: then it stores nothing about visitors and shows the direct contacts. When on, requests are stored in `cv.requests` of the same postgres; `COMPOSE_FILE=docker-compose.yaml:flow.yaml` adds the board at `/admin/requests`, see `deploy/flow/README.md`.
