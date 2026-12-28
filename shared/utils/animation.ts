// Match immutable CMS asset names so replacing a GIF also retires its local transcode.
const animations = new Set([
    '1797728075608-tv0tr5b.gif',
    '1797728666276-2qz4zry.gif',
    '1797728666361-4pjcliz.gif',
    '1797728666415-sjab09i.gif',
])

export function animationFor(src?: string): { video: string, poster: string } | undefined {
    const name = src?.split('/').pop()
    if (!name || !animations.has(name)) return
    const base = `/animator/${name.slice(0, -4)}`
    return { video: `${base}.mp4`, poster: `${base}.webp` }
}
