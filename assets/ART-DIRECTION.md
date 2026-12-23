# Art direction

The page is one print. Scrolling separates its plates and puts them back. Patterns live only
on plates and prints, never as wallpaper.

## Source images

Generated with the built-in ImageGen tool on 17 November 2026. The visual direction was
studied from the seven images of an [external carousel](https://x.com/zzurcz/status/2122462059723907227).
Those references were downloaded and inspected; the images made for this site are new and
carry none of the carousel's text or marks. The originals stay in the local library of
generated images. Type and marks are always HTML. Converted to WebP with ImageMagick.

| source | used for |
|---|---|
| stairway (portrait 4:5) | the hero print and its figure |
| industrial series (landscape 5:3) | the fifteen tank studies |
| plaza (landscape 16:9) | the manifesto |
| scaffolding (portrait 4:5) | not used since the redesign |
| paper (square, seamless) | the grain |

## How the layers were cut

The hero photograph (blue sky, travertine stairway, solitary figure) is cut into registered
sheets: sky, type, architecture, figure and grain. All CSS placement uses source-image units
(`--u`), measured on the 1122 x 1402 original, so every sheet stays in register.

- The sky is keyed out and never shipped: it is flat brand cobalt in CSS, so it fits any
  aspect ratio.
- The figure is removed from the architecture, the stairs behind it are rebuilt, and it
  becomes its own sheet.
- The architecture is extended sideways for wide screens, and recomposed with a longer
  foreground shadow for tall ones.
- The type sheet is HTML, standing between the sky and the parapet.

| file | what it is |
|---|---|
| `architecture-wide.webp` | sky keyed out, figure removed and stairs rebuilt behind it, extended 480 px left and 130 px right. Origin of the canvas: x -480, y 130 |
| `architecture-tall.webp` | portrait crop of the same cut with the foreground shadow extended downwards. Origin: x 150, y 200 |
| `figure.webp` | the walker at 3x, silhouette smoothed. Source box: x 526.7 to 581, y 1104 to 1290. Protocol 7 prints it in negative |
| `plate-signal.webp`, `plate-system.webp`, `plate-surface.webp` | pre-rendered method prints, used when WebGL is not available |
| `plaza.webp` | the plaza photograph with the sky keyed out, cropped to its lower part, the low raised block left of the stairs trimmed so the word stays readable |
| `tanks.webp` | fifteen tank studies, each re-cropped so every sphere shares one centre and radius |
| `average.webp` | the exact mean of the fifteen studies, for the static page |
| `grain.webp` | tileable print grain with alpha |
| `og.jpg` | share image, 1200 x 630 |

The walker's shadow in the contact section is an inline SVG path (the outline treated as a
stack of ellipses and projected on the ground by a low sun), not an image. The
engraved seven of protocol 7 is drawn at run time on a canvas.

Fonts: Manrope variable and a subset of Zen Kaku Gothic New, both under the SIL OFL.

## Prompts

Base of the first three images:

> Art direction for wired layer co.: refined architectural editorial photography, cobalt blue #1f45e0, warm ivory concrete and matte uncoated paper. Real photographic detail and subtle analog print grain, understated sophisticated brand imagery. No text, no letters, no logos, no watermarks, no UI, no vector illustration.

### Stairway

> Portrait 4:5 architectural photograph. Monumental pale travertine / warm ivory concrete stairway ascending from bottom left toward center, massive simple wall on right edge, rich uninterrupted cobalt blue sky occupying upper 65 percent, tiny solitary person seen from behind in dark clothes at base of stairs in lower middle, human scale against monumental architecture. Hard midday sunlight from upper left, long precise charcoal diagonal shadow across concrete foreground. Clean geometric composition with large blue negative space at upper center for later HTML typography. Tactile limestone, film grain, premium print campaign, realistic architecture, restrained and quiet.

### Industrial series

> Landscape 5:3 photographic typology contact sheet: EXACTLY fifteen distinct black and white photographs in a perfectly regular FIVE COLUMN by THREE ROW grid. Every photograph depicts a different spherical industrial gas storage tank, steel legs, ladders, pipework, catwalk, aged steel texture, photographed straight on with consistent camera distance and overcast sky, inspired by archival industrial architectural documentation. Thin equal warm ivory gutters between all fifteen photos, zero outer border. Consistent exposures, crisp detailed analog silver gelatin black and white photography printed on uncoated ivory paper, no text, no numbering. The photographs must be realistic and structurally coherent, spherical tanks fill each frame.

### Plaza

> Wide landscape 16:9 architectural campaign photograph. Huge saturated cobalt blue sky occupies top 70 percent, smooth rich blue with subtle photographic tonal depth. Bottom 30 percent: monumental pale ivory concrete plaza, low sculptural geometric walls and broad stairs on far right, single tiny person seen from behind in dark clothing at lower right third walking toward stairs. Large dramatic triangular shadow entering from bottom right. Keep LEFT TWO THIRDS of the whole image very dark even cobalt blue and empty so white HTML quote will be legible there. Refined surreal scale but physically plausible photograph, sunlit travertine and crisp shadows, tactile analog grain.

### Scaffolding

> Portrait 4:5 fine art architectural photograph of construction scaffolding wrapped in translucent off-white protective fabric. Coherent silver steel poles, diagonal braces, couplers and overlapping translucent sheets with real delicate folds, no workers, no signs. Soft diffused overcast daylight, near monochrome warm ivory and silver gray, airy high key exposure, fade toward pure warm white at left with more structural detail on right. Quiet architectural study for wired layer co website contact section, subtle scan grain on matte uncoated paper. Photographic realism, sophisticated architectural editorial, no vectors, no lettering, no logos, no watermark.

### Paper

> Square seamless repeating background texture for a website. Flatbed scan of a clean sheet of matte white uncoated office printer paper, Brazilian papel sulfite. Entire image uniform neutral very light gray with barely visible fine interwoven cellulose fibers and delicate random graphite-size grain. Soft even diffuse scanner illumination, no directional light, no shadows, no edges, no objects, no letters, no stains, no folds, no creases, no vignette. Extremely fine subtle texture, natural paper fibers, seamless tileable composition, not rough handmade paper or canvas.

