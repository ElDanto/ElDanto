export type Corner = 'tl' | 'tr' | 'bl' | 'br'

const CORNERS: Corner[] = ['tl', 'tr', 'bl', 'br']

// Blocks go left, right, left, right down the page, so two neighbours are never cut on the same side
export const corner = (index: number): Corner => CORNERS[index % CORNERS.length]!

// Opening a row or filtering projects changes which blocks are neighbours: picks the corners again by what is on the page now
export function cuts(root: HTMLElement): void {
    const set = (element: HTMLElement, value: Corner): void => {
        if (element.dataset.cut !== value) element.dataset.cut = value
    }

    let index = 0
    for (const element of root.querySelectorAll<HTMLElement>('[data-cut], [data-tiles]')) {
        if (element.closest('[inert]') || element.parentElement?.closest('[data-tiles]')) continue
        if (element.dataset.tiles !== undefined) {
            tiles(element, set)
            index = 1
        } else {
            set(element, element.dataset.fixed as Corner | undefined ?? corner(index))
            index += 1
        }
    }
}

// Same rule for the bento grid: from the bottom up, every tile takes the side opposite to the tile under it
function tiles(grid: HTMLElement, set: (element: HTMLElement, value: Corner) => void): void {
    const below = [1, 0, 1]
    const list = [...grid.querySelectorAll<HTMLElement>('[data-cut]:not([data-leaving])')].reverse()
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
    list.forEach((element, index) => {
        const style = getComputedStyle(element)
        const start = Number(style.gridColumnStart) - 1 || 0
        const width = Number(/span (\d+)/.exec(style.gridColumnEnd)?.[1] ?? 1)
        const side = columns < 3 ? index % 2 : 1 - (below[start] ?? 0)
        for (let column = start; column < start + width; column++) below[column] = side
        set(element, (side ? ['tr', 'br'] as const : ['tl', 'bl'] as const)[index % 2]!)
    })
}
