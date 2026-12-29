import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { DefaultHighlightLangs } from '@nuxtjs/mdc'
import tailwindcss from '@tailwindcss/vite'

const satoriRequire = createRequire(createRequire(import.meta.url).resolve('satori'))

// CMS media: the public address from STORAGE_PUBLIC_URL and the bucket behind it.
const media = {
    cdn: 'https://glederibeefedask.begetcdn.cloud/',
    origin: 'https://s3.ru1.storage.beget.cloud/6643cc6cfe13-cv/',
}
const imageDomains = Object.values(media).map((url) => new URL(url).host)

const site = {
    url: 'https://cv.eldanto.ru',
    author: 'ElDanto',
}

// Empty ids switch the metrics off.
const metrics = {
    yandex: 0,
    gtag: '',
}

const csp = `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; font-src 'self' data:; media-src 'self' ${new URL(media.cdn).origin}; connect-src 'self' https: wss:; frame-src 'self' https:; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'`

// Lazy chunks list the stylesheets they need by name, but Vite leaves those names out of the chunk hash.
// Without this a release that only changes CSS keeps the JS names, and cached JS brings the old styles back.
const styleHash = (): ReturnType<typeof tailwindcss>[number] => {
    const styles = new Map<string, string>()
    return {
        name: 'style-hash',
        apply: 'build',
        applyToEnvironment: (environment) => environment.name === 'client',
        transform: {
            filter: { id: /\.css(?:\?|$)|[?&]type=style/ },
            handler(code, id) { styles.set(id, code) },
        },
        augmentChunkHash(chunk) {
            if (!chunk.dynamicImports.length) return
            // fonts and images are still random placeholders here, the hash needs their final names
            const css = [...styles.values()].map((code) => code.replace(/__VITE_ASSET__([\w$]+)__/g, (_, id: string) => this.getFileName(id)))
            return createHash('sha256').update(css.sort().join()).digest('hex')
        },
    }
}

export default defineNuxtConfig({
    compatibilityDate: '2025-05-15',
    devtools: { enabled: true },
    icon: {
        // Windows and the other theme are not in the server HTML: without the bundle their icons are fetched after the button is already shown
        clientBundle: { scan: true },
    },
    css: ['~/assets/css/main.css'],
    vite: { plugins: [tailwindcss() as any, styleHash()] },
    site: { url: site.url },
    robots: { disallow: ['/admin', '/content', '/api'] },
    nitro: {
        preset: 'node-cluster',
        compressPublicAssets: true,
        serverAssets: [{ baseName: 'fonts', dir: '../public/fonts' }],
        storage: {
            'chat:requests': { driver: 'fs', base: './.data/chat-requests' },
            'cache:binary:ipx': { driver: 'fs', base: './.data/ipx-variants' },
            'ipx': { driver: 'fs', base: './.data/ipx' },
        },
        externals: {
            traceInclude: [satoriRequire.resolve('harfbuzzjs/hb.wasm')]
        }
    },
    routeRules: {
        '/admin/**': { ssr: false, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } },
        '/api/admin/**': { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } },
        // Page middleware caches the complete HTML so hydration does not depend on _payload.json.
        '/**': {
            headers: {
                'x-content-type-options': 'nosniff',
                'cross-origin-opener-policy': 'same-origin',
                'x-frame-options': 'SAMEORIGIN',
                'referrer-policy': 'strict-origin-when-cross-origin',
                'permissions-policy': 'camera=(), microphone=(), geolocation=()',
                'content-security-policy': csp
            }
        },
        '/api/**': { cache: false },
        '/vendor/**': { cache: false },
        '/_ipx/**': { cache: false },
        '/_fonts/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
        '/api/sitemap': { cache: { maxAge: 3600, swr: true, staleMaxAge: 86400 } },
    },
    app: {
        head: {
            charset: 'utf-8',
            viewport: 'width=device-width, initial-scale=1',
            meta: [
                { name: 'author', content: site.author },
                { name: 'copyright', content: `${site.author} @ ${new Date().getFullYear()}` },
                { name: 'robots', content: 'index, follow' }
            ],
            link: [
                { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
                { rel: 'icon', type: 'image/png', href: '/favicon.png' },
            ]
        },
    },
    fonts: {
        families: [
            { name: 'JetBrains Mono Variable', provider: 'none' },
            // static files for the OG images, see server/utils/useFonts.ts
            { name: 'CV Mono', src: '/fonts/mono-regular.ttf', weight: 400, global: true },
            { name: 'CV Mono', src: '/fonts/mono-bold.ttf', weight: 700, global: true },
        ],
    },
    hooks: {
        'build:manifest'(manifest) {
            // The assistant only opens on request. Keep its SDK off the initial page.
            for (const [id, chunk] of Object.entries(manifest)) {
                if (id.endsWith('assistant/Assistant.vue')) chunk.prefetch = false
                // SSR includes icon CSS. Only fetch Iconify when a new icon is mounted.
                if (chunk.dynamicImports) {
                    chunk.dynamicImports = chunk.dynamicImports.filter(dep => !dep.includes('@nuxt/icon/dist/runtime/components/'))
                }
            }
        },
        ready(nuxt) {
            // Nuxt supplies the Volar plugin through its own vue-router dependency.
            const plugin = 'vue-router/volar/sfc-route-blocks'
            const nuxtRequire = createRequire(createRequire(import.meta.url).resolve('nuxt/package.json'))
            nuxt.hook('prepare:types', ({ tsConfig }) => {
                const plugins = tsConfig.vueCompilerOptions?.plugins
                if (!plugins) return
                const index = plugins.indexOf(plugin)
                if (index >= 0) plugins[index] = nuxtRequire.resolve(plugin)
            })
        },
        'imports:extend'(imports) {
            for (let i = imports.length - 1; i >= 0; i -= 1) {
                const item = imports[i]
                if (item?.name === 'options' && item.from.includes('@nuxt/ui/dist/runtime/composables/useResizable')) {
                    imports.splice(i, 1)
                }
            }
        }
    },
    modules: [
        '@nuxtjs/i18n',
        '@pinia/nuxt',
        '@nuxt/ui',
        '@crumbleerp/clarity',
        '@nuxt/fonts',
        '@nuxtjs/seo',
        '@nuxt/image',
        '@nuxtjs/mdc',
        'nuxt-og-image',
        'nuxt-gtag',
    ],
    i18n: {
        strategy: 'prefix',
        // see plugins/transition.client.ts
        skipSettingLocaleOnNavigate: true,
        compilation: {
            strictMessage: false,
        },
        defaultLocale: 'ru',
        locales: [
            { code: 'en', language: 'en-US', file: 'en.ts' },
            { code: 'ru', language: 'ru-RU', file: 'ru.ts' }
        ],
        bundle: {
            optimizeTranslationDirective: false
        }
    },
    ui: {
        prefix: 'Nuxt',
        experimental: { componentDetection: ['ChatMessage', 'Textarea', 'Avatar', 'Toast', 'Toaster'] },
    },
    serverHandlers: [{ route: '/_ipx/**', handler: '~~/server/handlers/ipx.ts' }],
    image: {
        domains: imageDomains,
    },
    mdc: {
        highlight: { langs: [...DefaultHighlightLangs, 'graphql'] },
        headings: {
            anchorLinks: false
        }
    },
    colorMode: {
        preference: 'dark',
        fallback: 'dark',
    },
    runtimeConfig: {
        databaseUrl: '',
        flow: { endpoint: '', session: '' },
        adminCmsUrl: 'http://clarity:3000/content',
        github: { token: '' },
        requests: { email: { host: '', port: 465, user: '', password: '', from: '', to: [] as string[] } },
        hcaptcha: { secret: '' },
        deepseek: { token: '', url: 'https://api.deepseek.com', models: '' },
        ai: {
            providers: ['deepseek'],
            recheck: 10,
            secret: '',
            mcp: '',
            debug: false,
            opencode: { bin: 'opencode', home: '' },
        },
        searxng: { url: '' },
        libreoffice: { bin: 'soffice' },
        redis: { url: '' },
        ipx: {
            domains: imageDomains,
            ...media,
        },
        cache: { pages: 120, stale: 600, cv: 259200, ipx: 2592000 },
        public: {
            // the chat needs a model key, see README; without it the buttons lead straight to the contacts
            assistant: false,
            // off: the chat keeps nothing about visitors and points to the direct contacts instead
            assistantRequests: false,
            site,
            metrics,
            locales: ['ru', 'en'],
            themes: ['dark', 'light'],
            theme: {
                background: { dark: '#0c0c0c', light: '#e3e4e2' },
                font: { dark: '#f4f4f4', light: '#171918' },
                border: { dark: '#2b2b2b', light: '#e4e6e4' },
                accent: '#08705f',
            },
            schema: {
                person: {
                    fullname: 'Даниил Татаренко',
                    position: 'Backend Developer',
                },
                organization: {
                    legalName: 'ИП Татаренко Даниил Сергеевич',
                    inn: '482621861054',
                    ogrn: '325480000060930',
                },
            },
        },
    },
    $development: {
        // The local CMS is served over plain http
        routeRules: {
            '/**': { headers: { 'content-security-policy': csp.replace('connect-src', 'connect-src http://localhost:3001') } },
        },
        runtimeConfig: {
            adminCmsUrl: '',
            ai: { secret: 'dev-mcp-secret' },
            searxng: { url: 'http://127.0.0.1:8890' },
            ipx: { domains: ['localhost:9000'] },
        },
        image: { domains: ['localhost:9000'] },
    },
    gtag: {
        initMode: 'manual',
        id: metrics.gtag,
        url: '/vendor/gtag/js'
    },
    schemaOrg: { enabled: false },
    sitemap: {
        exclude: ['/admin', '/admin/**', '/content/**'],
        sources: [
            '/api/sitemap',
        ]
    },
    experimental: {
        typescriptPlugin: true,
        payloadExtraction: false,
        viewTransition: true,
    },
    typescript: {
        tsConfig: { include: ['../test/**/*', '../vitest.config.ts', '../drizzle.config.ts'] },
    },
    ogImage: {
        componentDirs: ['og'],
    }
})
