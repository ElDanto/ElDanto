import { groq } from '@crumbleerp/clarity'

export const galleryProjection = groq`select(
    count(gallery) > 0 => gallery[]{ "src": poster.asset->url, "video": video.asset->url },
    images[]{ "src": asset->url }
)[defined(src)]`
