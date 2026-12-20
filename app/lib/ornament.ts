// asanoha, the hemp leaf pattern: one tile for images rendered outside the page CSS, the same as assets/svg/asanoha-*.svg
const TILE = { width: 72, height: 124.708, path: 'M0.00 41.57L-36.00 62.35M0.00 41.57L36.00 62.35M0.00 41.57L0.00 0.00M0.00 83.14L-36.00 62.35M0.00 83.14L36.00 62.35M0.00 83.14L0.00 124.71M72.00 41.57L36.00 62.35M72.00 41.57L108.00 62.35M72.00 41.57L72.00 0.00M72.00 83.14L36.00 62.35M72.00 83.14L108.00 62.35M72.00 83.14L72.00 124.71M36.00 20.78L0.00 0.00M36.00 20.78L72.00 0.00M36.00 20.78L36.00 62.35M36.00 103.92L0.00 124.71M36.00 103.92L72.00 124.71M36.00 103.92L36.00 62.35M-36.00 62.35L0.00 0.00M-36.00 62.35L0.00 124.71M-36.00 62.35L36.00 62.35M0.00 0.00L36.00 62.35M0.00 0.00L72.00 0.00M0.00 124.71L36.00 62.35M0.00 124.71L72.00 124.71M36.00 62.35L72.00 0.00M36.00 62.35L72.00 124.71M36.00 62.35L108.00 62.35M72.00 0.00L108.00 62.35M72.00 124.71L108.00 62.35' }

export const ornament = (color: string, opacity: number, scale = 1): { src: string, width: number, height: number } => {
    const width = TILE.width * scale
    const height = TILE.height * scale
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${TILE.width} ${TILE.height}"><path fill="none" stroke="${color}" stroke-opacity="${opacity}" d="${TILE.path}"/></svg>`
    return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, width, height }
}
