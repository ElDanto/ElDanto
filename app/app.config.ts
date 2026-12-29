export default defineAppConfig({
    ui: {
        icons: {
            arrowDown: 'mingcute:down-line',
            arrowLeft: 'mingcute:left-line',
            arrowRight: 'mingcute:right-line',
            arrowUp: 'mingcute:up-line',
            caution: 'mingcute:alert-line',
            check: 'mingcute:check-line',
            chevronDoubleLeft: 'mingcute:arrows-left-line',
            chevronDoubleRight: 'mingcute:arrows-right-line',
            chevronDown: 'mingcute:down-line',
            chevronLeft: 'mingcute:left-line',
            chevronRight: 'mingcute:right-line',
            chevronUp: 'mingcute:up-line',
            close: 'mingcute:close-line',
            copy: 'mingcute:copy-2-line',
            copyCheck: 'mingcute:check-line',
            dark: 'mingcute:moon-line',
            light: 'mingcute:sun-line',
            ellipsis: 'mingcute:more-1-line',
            error: 'mingcute:close-circle-line',
            external: 'mingcute:external-link-line',
            eye: 'mingcute:eye-line',
            eyeOff: 'mingcute:eye-close-line',
            file: 'mingcute:file-line',
            folder: 'mingcute:folder-line',
            folderOpen: 'mingcute:folder-open-line',
            hash: 'mingcute:hashtag-line',
            info: 'mingcute:information-line',
            loading: 'mingcute:loading-3-line',
            menu: 'mingcute:menu-line',
            minus: 'mingcute:subtract-line',
            panelClose: 'mingcute:layout-rightbar-close-line',
            panelOpen: 'mingcute:layout-rightbar-open-line',
            plus: 'mingcute:add-line',
            reload: 'mingcute:refresh-anticlockwise-1-line',
            search: 'mingcute:search-line',
            stop: 'mingcute:stop-line',
            success: 'mingcute:check-circle-line',
            system: 'mingcute:settings-2-line',
            tip: 'mingcute:bulb-line',
            upload: 'mingcute:upload-line',
            warning: 'mingcute:warning-line'
        },
        formField: {
            slots: {
                label: 'text-xs text-dimmed'
            }
        },
        button: {
            slots: {
                base: 'corner rounded-none text-nowrap active:scale-97'
            },
            compoundVariants: [
                { color: 'primary' as const, variant: 'solid' as const, class: 'bg-primary px-5.5 py-2 text-sm font-bold text-white hover:bg-primary hover:brightness-115 active:bg-primary' },
                { color: 'neutral' as const, variant: 'soft' as const, class: 'bg-chip text-sm text-default hover:bg-chip hover:text-key active:bg-chip' },
                { color: 'neutral' as const, variant: 'soft' as const, square: true, class: 'corner-icon size-9 shrink-0 justify-center p-0' },
            ]
        },
        checkbox: {
            slots: {
                base: 'bg-muted',
                icon: 'scale-80'
            }
        },
        toast: {
            slots: {
                description: 'text-dimmed'
            }
        },
        badge: {
            slots: {
                base: 'transition-all'
            }
        },
        modal: {
            slots: {
                overlay: 'bg-page',
                content: 'rounded-none bg-page ring-0 shadow-none divide-y-0'
            }
        },
        slideover: {
            slots: {
                content: 'rounded-none bg-page ring-0 shadow-none divide-y-0'
            }
        }
    },
})