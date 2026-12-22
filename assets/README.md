# Music Angels demo artwork

The violin illustration, portraits and recital photograph were generated for this prototype with the built-in OpenAI image generation tool. They depict fictional people and scenes. [logo.png](./logo.png) is the official Music Angels logo, shown in the header by [Brand.tsx](../src/components/Brand.tsx). The app icon uses the full logo and the favicon uses its note.

These files ship with the app and work without an image service. The PNG illustration preserves transparency. The photos use JPEG compression. The avatar component displays a single cell of the contact sheet for each of nine members. Remaining members use initials.

## Violin spot illustration

[violin-spot.png](./violin-spot.png) uses the following prompt with transparency enabled.

> Use case: illustration-story. Create an exquisite wide horizontal isolated watercolor spot illustration for a refined classical music journal. Real transparent background. Subject: one entire vintage honey-ochre violin with dark navy fingerboard, lyrically tilted only 18 degrees above the horizontal, large varnished wood body at lower left, scroll at upper right. A delicate slim bow crosses below it, and one or two loose slender twigs with dusty blue-green olive leaves cradle the body coming out on the left, with a short flowing curved five-line musical staff and a few hand-drawn ink notes trailing away into the upper left. Fine pen-and-ink contours and confident, visibly textured loose dry-brush watercolor washes, painterly imperfections, watercolor speckles. A tasteful contemporary European concert programme illustration. Deep midnight navy ink, antique brass, warm burnt sienna and desaturated eucalyptus watercolor. High legibility when small, distinct silhouette, balanced and airy. Compose in a very wide landscape 2.5:1 layout, artwork fills the area with just a tiny clear margin on each side and no clipping. No words, no lettering, no typography, no people, no background rectangle, no vignette, no frame, no drop shadow, no mark or watermark.

## Member portraits

[portraits.jpg](./portraits.jpg) uses the following prompt.

> Use case: photorealistic-natural. A clean square contact sheet, EXACT 3 columns by 3 rows of equal square individual realistic profile photographs, nine unique fictional adults, absolutely no margins or gaps between photos, each image touching the adjacent one. Printed edge to edge, absolutely no text, no grid lines or frames. Each profile picture is a close-up head and shoulders, centered face, friendly genuine smile, looking towards viewer, candid natural light, normal skin textures, professional warm documentary arts nonprofit photography, backgrounds softly blurred outdoor trees or warm neutral music studios, no props, no instruments, varied colors and outfits. Clear bright daylight, high contrast, faces large for small profile avatars with slight headroom, hairstyles all visible. Top row: a 42-year-old East Asian woman with chin length black hair in a cream linen blouse, a black man around forty with short hair and trimmed beard wearing a light blue shirt, a Latina woman with dark wavy shoulder-length hair aged 29 in rust top. Middle row: a 20-year-old East Asian woman with long black hair and light tan blouse, a smiling 50 year old white man with salt and pepper hair, round glasses and navy jacket, a 21-year-old Indian man with dark hair in a green polo. Bottom row: a 23-year-old Black woman with dark tight curly hair in ivory sweater, a 20-year-old Spanish man with wavy chestnut hair and beige shirt, a 40-year-old white woman with wavy light brown hair wearing a blue sweater. Perfect SQUARE 3 by 3 photo array, equal cell sizes, no gutters, no labels.

## Recital photograph

[rose.jpg](./rose.jpg) uses the following prompt.

> Use case: photorealistic-natural. A single horizontal landscape candid editorial photograph, 3:2 aspect ratio, for an arts nonprofit publication. A small, informal classical music performance in the sunny, wood-paneled sitting room of an American senior residence. A young adult East Asian woman with dark hair tied back in a loose bun, ivory blouse, playing a violin under the chin in three-quarter view facing slightly right, and a young adult Black male cellist in a dark navy shirt playing a cello seated to her right. The two performers are the main subjects side by side, relaxed and concentrating on their music. A black folding music stand with open sheet music between them. Out of focus gray-haired heads and shoulders of older listeners only along the very lower foreground. Captured mid-phrase. Natural afternoon window light, soft greens of distant trees, warm maple wood, cream and navy. Intimate, genuine, unposed, real skin texture, subtle 35mm grain, fine art storytelling. Medium wide shot at seated audience eye level, subjects clearly visible, anatomically correct instruments, hands and bows. No words, logos, captions, borders or watermarks.

## Application and browser icons

- [icon.png](./icon.png) is the 1024 × 1024 application icon.
- [favicon.png](./favicon.png) is the 64 × 64 source for the Expo web favicon.
