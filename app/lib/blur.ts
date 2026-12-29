// A phone keeps a field focused after a tap elsewhere: a window would give the focus back to it on closing, scroll to it and open the keyboard
export function blur(): void {
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur()
}
