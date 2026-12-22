// Hand-shaded storybook inline SVG illustrations for Shop items, Item Box, and the radial Item Wheel.
// Consistent warm dark-sepia ink outlines (#2a1509) and per-instance gradient IDs prevent DOM clashes.

let svgUid = 0;

function uniqueSvg(markup) {
  const n = ++svgUid;
  return markup.replace(/\bid="([^"]+)"/g, `id="$1-${n}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${n})`);
}

const ITEM_SVGS = {
  potion: `
    <defs>
      <radialGradient id="pot-glass" cx=".34" cy=".25" r=".75">
        <stop stop-color="#f7fffb"/>
        <stop offset=".42" stop-color="#d2f7e4"/>
        <stop offset=".85" stop-color="#87c9a6"/>
        <stop offset="1" stop-color="#5a9978"/>
      </radialGradient>
      <radialGradient id="pot-liq" cx=".4" cy=".34" r=".72">
        <stop stop-color="#c4ff8a"/>
        <stop offset=".38" stop-color="#45db68"/>
        <stop offset=".78" stop-color="#199944"/>
        <stop offset="1" stop-color="#0b5c29"/>
      </radialGradient>
      <linearGradient id="pot-cork" x2="0" y2="1">
        <stop stop-color="#f0d59c"/>
        <stop offset=".48" stop-color="#c28342"/>
        <stop offset="1" stop-color="#7d4a1d"/>
      </linearGradient>
    </defs>
    <ellipse cx="32" cy="57" rx="18" ry="4.4" fill="#46250f" opacity=".25"/>
    <!-- Bulbous glass decanter -->
    <path d="M25.5 14h13v6.5l11.2 9.4a18.8 18.8 0 0 1 2.2 14.8C49.6 52.8 41.8 57 32 57s-17.6-4.2-19.9-12.3A18.8 18.8 0 0 1 14.3 29.9L25.5 20.5z" fill="url(#pot-glass)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- Luminous emerald liquid with organic swirl -->
    <path d="M13.5 35.8q9.5-5.6 18.5-.4t18.5-.4c1.4 10.4-6.4 19.6-18.5 19.6S12.1 45.4 13.5 35.8z" fill="url(#pot-liq)"/>
    <path d="M16.5 41.5c5.5 6.8 16.5 7.2 23.5 1.2 3.2-2.6 6.8-2.2 8.8.4-2.8 6.8-9.2 11.2-16.8 11.2-8.5 0-14.8-5.2-15.5-12.8z" fill="#0b5e2a" opacity=".38"/>
    <!-- Glowing meniscus & swirling caustic highlight -->
    <path d="M17.5 36.2q7-3.8 14.5-1.2t14.5-.2" fill="none" stroke="#e4ffba" stroke-width="2.2" stroke-linecap="round" opacity=".88"/>
    <path d="M24 46.5c5.5 3.6 14 2.5 17.5-2.8" fill="none" stroke="#9cff80" stroke-width="2" stroke-linecap="round" opacity=".62"/>
    <!-- Curved glass reflections & effervescent bubbles -->
    <path d="M23.5 22c-5.8 5-9.2 11.6-8.4 19.8 1.6-6.2 5.2-11.8 10.6-16.2z" fill="#ffffff" opacity=".78"/>
    <ellipse cx="22" cy="43.5" rx="3.2" ry="1.8" transform="rotate(-26 22 43.5)" fill="#eeffc9" opacity=".85"/>
    <circle cx="38.5" cy="45.5" r="2.2" fill="#e4ffba" opacity=".86"/>
    <circle cx="33.5" cy="39.5" r="1.4" fill="#f7ffe3" opacity=".92"/>
    <circle cx="28.5" cy="48.5" r="1.3" fill="#d9ffad" opacity=".78"/>
    <!-- Textured cork stopper & flared glass rim -->
    <path d="M24.2 6.8h15.6l-1.4 8.2H25.6z" fill="url(#pot-cork)" stroke="#2a1509" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M27 10h4M33 12h3" stroke="#703e16" stroke-width="1.2" opacity=".6" stroke-linecap="round"/>
    <rect x="22.2" y="13.8" width="19.6" height="4.4" rx="2.1" fill="#bfe8d4" stroke="#2a1509" stroke-width="2.2"/>
    <path d="M25 15.2h9" stroke="#ffffff" stroke-width="1.2" opacity=".75" stroke-linecap="round"/>
    <!-- Warm 4-point storybook sparkles -->
    <path d="M51.5 20l2 4.3 4.3 2-4.3 2-2 4.3-2-4.3-4.3-2 4.3-2zM11 21.5l1.3 2.9 2.9 1.3-2.9 1.3-1.3 2.9-1.3-2.9-2.9-1.3 2.9-1.3z" fill="#fff6a8" stroke="#a66f19" stroke-width=".85"/>
  `,

  maxPotion: `
    <defs>
      <linearGradient id="max-glass" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#fffaf0"/>
        <stop offset=".5" stop-color="#f2dec4"/>
        <stop offset="1" stop-color="#c9a585"/>
      </linearGradient>
      <linearGradient id="max-ruby" x1=".15" y1=".1" x2=".9" y2=".95">
        <stop stop-color="#ffcca3"/>
        <stop offset=".28" stop-color="#ff6642"/>
        <stop offset=".7" stop-color="#cc271b"/>
        <stop offset="1" stop-color="#7d1212"/>
      </linearGradient>
      <linearGradient id="max-cork" x2="0" y2="1">
        <stop stop-color="#f0d296"/>
        <stop offset=".55" stop-color="#be7f3d"/>
        <stop offset="1" stop-color="#78451a"/>
      </linearGradient>
    </defs>
    <ellipse cx="32" cy="57.5" rx="15" ry="3.8" fill="#46250f" opacity=".24"/>
    <!-- Faceted diamond crystal glass flask (matching Image 2) -->
    <path d="M26.5 13h11v6.2L53.5 36 32 56.8 10.5 36l16-16.8z" fill="url(#max-glass)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- Glowing ruby-coral potion fill inside diamond -->
    <path d="M32 23.5L48.5 36 32 52.2 15.5 36z" fill="url(#max-ruby)"/>
    <!-- Facet planes for authentic cut-crystal depth -->
    <path d="M32 23.5L48.5 36 32 39.5z" fill="#ff9e78" opacity=".45"/>
    <path d="M32 39.5L48.5 36 32 52.2z" fill="#7a0f12" opacity=".42"/>
    <path d="M32 23.5L15.5 36 32 39.5z" fill="#fff0d4" opacity=".35"/>
    <path d="M32 19.2v33M15.5 36h33" stroke="#fff2d6" stroke-width="1.2" opacity=".42"/>
    <!-- Bright specular glass highlight along upper-left crystal facet -->
    <path d="M29 22.5L18.5 34.5l4.2 2.4L30 27.5z" fill="#ffffff" opacity=".76"/>
    <!-- Cork stopper & sculpted glass rim -->
    <path d="M25.5 6.8h13l-1.2 7H26.7z" fill="url(#max-cork)" stroke="#2a1509" stroke-width="2.3" stroke-linejoin="round"/>
    <rect x="23.5" y="13" width="17" height="4.2" rx="1.9" fill="#e8cfa8" stroke="#2a1509" stroke-width="2.1"/>
    <!-- Warm golden crystal sparkle -->
    <path d="M51 17.5l1.8 3.8 3.8 1.8-3.8 1.8-1.8 3.8-1.8-3.8-3.8-1.8 3.8-1.8z" fill="#fff5a3" stroke="#a66f19" stroke-width=".8"/>
  `,

  flash: `
    <defs>
      <radialGradient id="fls-core" cx=".38" cy=".34" r=".66">
        <stop stop-color="#ffffff"/>
        <stop offset=".32" stop-color="#fff9c4"/>
        <stop offset=".68" stop-color="#ffd23d"/>
        <stop offset="1" stop-color="#cf7613"/>
      </radialGradient>
      <linearGradient id="fls-rayA" x2="0" y2="1">
        <stop stop-color="#fff7b5"/>
        <stop offset=".55" stop-color="#f7be2e"/>
        <stop offset="1" stop-color="#b86510"/>
      </linearGradient>
    </defs>
    <ellipse cx="32" cy="57.5" rx="14" ry="3.4" fill="#46250f" opacity=".2"/>
    <!-- Soft warm solar halo behind spikes -->
    <circle cx="32" cy="32" r="22" fill="#ffe77a" opacity=".28"/>
    <!-- 8 Crisp tapered sun rays -->
    <g stroke="#2a1509" stroke-width="2.2" stroke-linejoin="round">
      <polygon points="32,4.5 36.6,17.5 27.4,17.5" fill="url(#fls-rayA)"/>
      <polygon points="32,59.5 36.6,46.5 27.4,46.5" fill="url(#fls-rayA)"/>
      <polygon points="4.5,32 17.5,27.4 17.5,36.6" fill="url(#fls-rayA)"/>
      <polygon points="59.5,32 46.5,27.4 46.5,36.6" fill="url(#fls-rayA)"/>
      <polygon points="12,12 23.2,18.2 18.2,23.2" fill="#ffdc54"/>
      <polygon points="52,12 45.8,23.2 40.8,18.2" fill="#ffdc54"/>
      <polygon points="12,52 18.2,40.8 23.2,45.8" fill="#f0b026"/>
      <polygon points="52,52 40.8,45.8 45.8,40.8" fill="#e69e1e"/>
    </g>
    <!-- Clean luminous sunstone orb with subtle ring & bright catchlight (matching Image 2) -->
    <circle cx="32" cy="32" r="14.2" fill="url(#fls-core)" stroke="#2a1509" stroke-width="2.5"/>
    <circle cx="32" cy="32" r="9.6" fill="none" stroke="#fff6ba" stroke-width="1.4" opacity=".68"/>
    <ellipse cx="27.5" cy="26.5" rx="4.2" ry="2.6" transform="rotate(-28 27.5 26.5)" fill="#ffffff" opacity=".88"/>
  `,

  trap: `
    <defs>
      <radialGradient id="trp-hole" cx=".5" cy=".42" r=".58">
        <stop stop-color="#120904"/>
        <stop offset=".68" stop-color="#2c190d"/>
        <stop offset="1" stop-color="#5c391c"/>
      </radialGradient>
      <linearGradient id="trp-soil" x2="0" y2="1">
        <stop stop-color="#ad7947"/>
        <stop offset=".45" stop-color="#7d4f27"/>
        <stop offset="1" stop-color="#4d2c12"/>
      </linearGradient>
      <linearGradient id="trp-leafL" x2="0" y2="1">
        <stop stop-color="#bcf56c"/>
        <stop offset=".5" stop-color="#4ea83a"/>
        <stop offset="1" stop-color="#23571e"/>
      </linearGradient>
      <linearGradient id="trp-leafD" x2="0" y2="1">
        <stop stop-color="#87d952"/>
        <stop offset=".55" stop-color="#39852c"/>
        <stop offset="1" stop-color="#1c4717"/>
      </linearGradient>
    </defs>
    <!-- Shaded earthen pit rim with textured dirt clods (matching Image 2 Pitfall Trap) -->
    <ellipse cx="32" cy="46.5" rx="25.5" ry="12.5" fill="url(#trp-soil)" stroke="#2a1509" stroke-width="2.5"/>
    <path d="M10 47c4 7 14 11 22 11s18-4 22-11" fill="none" stroke="#3c200d" stroke-width="2.2" opacity=".5"/>
    <!-- Deep pit cavity -->
    <ellipse cx="32" cy="44.5" rx="19.5" ry="8.6" fill="url(#trp-hole)" stroke="#2a1509" stroke-width="2.2"/>
    <!-- Woven criss-cross rope snare netting stretched over pit -->
    <g fill="none" stroke="#d9a45b" stroke-width="2.1" stroke-linecap="round" opacity=".88">
      <path d="M16 42q16-4 32 0M15 46q17-3 34 0M19 50q13-2 26 0"/>
      <path d="M21 38l-3 12M28 36l-1 16M36 36l1 16M43 38l3 12"/>
    </g>
    <!-- Small earthen pebbles on mound -->
    <ellipse cx="13" cy="49.5" rx="3" ry="1.8" fill="#8f5d32" stroke="#2a1509" stroke-width="1.4"/>
    <ellipse cx="50.5" cy="49" rx="2.6" ry="1.6" fill="#8f5d32" stroke="#2a1509" stroke-width="1.4"/>
    <!-- Broad, graceful arched jungle leaves sprouting from pitfall (matching Image 2) -->
    <path d="M31 44C25 32 16 26 7 26c4 10 11 16 21 20" fill="url(#trp-leafD)" stroke="#1d3614" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M33 44C39 31 48 25 57 25c-4 10-11 16-21 20" fill="url(#trp-leafD)" stroke="#1d3614" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M31.5 43C24 29 17 20 11 14c10 2 17 11 21 28" fill="url(#trp-leafL)" stroke="#1d3614" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M32.5 43C40 28 47 19 53 13c-10 2-17 11-21 29" fill="url(#trp-leafL)" stroke="#1d3614" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M32 43c-4.5-13-4-24 0-33 4.5 9 4.5 20 0 33z" fill="#aef263" stroke="#1d3614" stroke-width="2.2" stroke-linejoin="round"/>
    <!-- Delicate sunlit leaf midrib veins -->
    <path d="M32 17v22M17 20l11 18M47 19l-11 19M14 31l13 10M50 30l-13 11" stroke="#edffb8" stroke-width="1.35" stroke-linecap="round" opacity=".82"/>
  `,

  shockTrap: `
    <defs>
      <linearGradient id="shk-plate" x2="0" y2="1">
        <stop stop-color="#f2f6f7"/>
        <stop offset=".45" stop-color="#b7c4c9"/>
        <stop offset=".85" stop-color="#76878f"/>
        <stop offset="1" stop-color="#4e5e66"/>
      </linearGradient>
      <linearGradient id="shk-bolt" x2="0" y2="1">
        <stop stop-color="#fffed1"/>
        <stop offset=".38" stop-color="#ffe03b"/>
        <stop offset=".82" stop-color="#f09c16"/>
        <stop offset="1" stop-color="#bd620a"/>
      </linearGradient>
    </defs>
    <ellipse cx="32" cy="54.5" rx="23" ry="5.6" fill="#46250f" opacity=".24"/>
    <!-- Heavy beveled metallic snare plate with bolted corner pads (matching Image 2) -->
    <polygon points="7.5,47.5 19.5,35.5 44.5,35.5 56.5,47.5 45.5,56 18.5,56" fill="url(#shk-plate)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M19.5 38.2h25" stroke="#ffffff" stroke-width="1.5" opacity=".75"/>
    <!-- Dark insulated inner coil housing -->
    <polygon points="15.5,46.5 23.5,39 40.5,39 48.5,46.5 41.5,52 22.5,52" fill="#324652" stroke="#221007" stroke-width="2" stroke-linejoin="round"/>
    <!-- Glowing amber-gold capacitor terminals -->
    <circle cx="19" cy="46.5" r="2.8" fill="#ffe659" stroke="#2a1509" stroke-width="1.5"/>
    <circle cx="45" cy="46.5" r="2.8" fill="#ffe659" stroke="#2a1509" stroke-width="1.5"/>
    <path d="M23 46.5h18" stroke="#85e0ff" stroke-width="1.8" stroke-dasharray="3 2" opacity=".8"/>
    <!-- Soft electric glow behind lightning bolt -->
    <ellipse cx="32" cy="28" rx="14" ry="17" fill="#fff07a" opacity=".25"/>
    <!-- Dynamic crackling golden lightning bolt -->
    <path d="M38 6.5L17.5 30.5h12.8L24.5 48 47.5 22.5H34.5z" fill="url(#shk-bolt)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M35 12.5L23.5 27.5h9l-3 11.5L41.5 25h-8.8z" fill="#fffde3" opacity=".82"/>
    <!-- Crisp radiating electric sparks -->
    <path d="M11 22l7 4.2M53 22l-7 4.2M13 33.5l6.5-1.5M51 33.5l-6.5-1.5M20 14l4 4M45 14l-4 4" stroke="#ffcf29" stroke-width="2.4" stroke-linecap="round"/>
  `,

  seed: `
    <defs>
      <radialGradient id="sed-body" cx=".34" cy=".28" r=".72">
        <stop stop-color="#ffd47a"/>
        <stop offset=".28" stop-color="#f56e25"/>
        <stop offset=".72" stop-color="#ba2a14"/>
        <stop offset="1" stop-color="#691208"/>
      </radialGradient>
      <linearGradient id="sed-cap" x2="0" y2="1">
        <stop stop-color="#9fe858"/>
        <stop offset=".6" stop-color="#48942e"/>
        <stop offset="1" stop-color="#224f18"/>
      </linearGradient>
    </defs>
    <ellipse cx="32" cy="56.5" rx="16.5" ry="4.2" fill="#46250f" opacity=".24"/>
    <!-- Fiery ribbed Might Seed botanical nut -->
    <path d="M32 13.5C44.5 18.5 51 29.5 49.2 42c-1.4 9.5-8.4 14.5-17.2 14.5S16.2 51.5 14.8 42C13 29.5 19.5 18.5 32 13.5z" fill="url(#sed-body)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- Organic sculpted seed husk ribs with warm ember-gold fissures -->
    <path d="M32 16v39" stroke="#661108" stroke-width="2.3" stroke-linecap="round"/>
    <path d="M32 16C24 24 22.5 38 25.5 54M32 16C40 24 41.5 38 38.5 54" fill="none" stroke="#75150a" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M31.2 19v33M25 27c-1.5 7-1 15 .5 21M39 27c1.5 7 1 15-.5 21" fill="none" stroke="#ffbe55" stroke-width="1.2" opacity=".68" stroke-linecap="round"/>
    <!-- Glossy sunlit botanical specular curve -->
    <path d="M23 23c-4 5.5-5.5 12.5-4.2 19.5 1.4-5.5 3.6-11.2 6.8-16.2z" fill="#ffe7b3" opacity=".62"/>
    <!-- Leafy calyx crown & curled stem -->
    <path d="M22 17.5c4-4.5 16-4.5 20 0-4 2.8-16 2.8-20 0z" fill="url(#sed-cap)" stroke="#1f3815" stroke-width="2.1" stroke-linejoin="round"/>
    <path d="M31.5 14.5c.8-4.8 4.8-8.2 10.5-8.5-2.2 4.2-5 6.8-9.5 8.5z" fill="#8ee04f" stroke="#1f3815" stroke-width="2" stroke-linejoin="round"/>
    <path d="M31.5 14.5c-2.5-4.2-7-6.2-11-5.2 2.4 3.2 5.8 5 10.5 5.6z" fill="#63ba38" stroke="#1f3815" stroke-width="1.9" stroke-linejoin="round"/>
    <!-- Warm ember power sparkle -->
    <path d="M51.5 18l1.7 3.6 3.6 1.7-3.6 1.7-1.7 3.6-1.7-3.6-3.6-1.7 3.6-1.7z" fill="#fff094" stroke="#a85c12" stroke-width=".75"/>
  `,

  guard: `
    <defs>
      <radialGradient id="grd-shell" cx=".34" cy=".28" r=".72">
        <stop stop-color="#c4f3ff"/>
        <stop offset=".35" stop-color="#4ba8cf"/>
        <stop offset=".78" stop-color="#22628a"/>
        <stop offset="1" stop-color="#113652"/>
      </radialGradient>
      <linearGradient id="grd-gold" x2="0" y2="1">
        <stop stop-color="#fff4b8"/>
        <stop offset=".45" stop-color="#d99d3b"/>
        <stop offset="1" stop-color="#7d4a16"/>
      </linearGradient>
    </defs>
    <ellipse cx="32" cy="56.5" rx="16.5" ry="4.2" fill="#46250f" opacity=".24"/>
    <!-- Armored faceted Adamant/Armor Seed with overlapping dragon-scale plates -->
    <path d="M32 11.5L47.5 22.5L49.5 39.5L32 56.5L14.5 39.5L16.5 22.5Z" fill="url(#grd-shell)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- Overlapping armored botanical scale chevrons -->
    <path d="M16.5 27.5L32 36L47.5 27.5M15.5 37.5L32 46.5L48.5 37.5" fill="none" stroke="#153c59" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M18.5 26L32 33.8L45.5 26M17.8 36L32 44L46.2 36" fill="none" stroke="#b8f0ff" stroke-width="1.3" opacity=".72" stroke-linejoin="round"/>
    <!-- Central antique gold-bronze armored spine ridge -->
    <path d="M32 13L38.5 24.5L32 53L25.5 24.5Z" fill="url(#grd-gold)" stroke="#2a1509" stroke-width="2" stroke-linejoin="round"/>
    <path d="M32 16.5L28 24.5L32 46" fill="none" stroke="#fff7d1" stroke-width="1.5" opacity=".72"/>
    <!-- Crisp metallic specular highlight on left armored facet -->
    <path d="M19.5 23.5L27 19L24.5 30L18.5 27Z" fill="#e6fbff" opacity=".68"/>
    <!-- Short bronze-olive calyx stem -->
    <path d="M27.5 11.5c1.5-3.8 7.5-3.8 9 0z" fill="#73b856" stroke="#223b18" stroke-width="2" stroke-linejoin="round"/>
  `,

  demondrug: `
    <defs>
      <radialGradient id="dem-glass" cx=".34" cy=".24" r=".72">
        <stop stop-color="#fff2ef"/>
        <stop offset=".45" stop-color="#f2cbc6"/>
        <stop offset="1" stop-color="#a8706e"/>
      </radialGradient>
      <radialGradient id="dem-liq" cx=".4" cy=".34" r=".72">
        <stop stop-color="#ff9978"/>
        <stop offset=".36" stop-color="#e32929"/>
        <stop offset=".78" stop-color="#960e19"/>
        <stop offset="1" stop-color="#52060d"/>
      </radialGradient>
      <linearGradient id="dem-bronze" x2="0" y2="1">
        <stop stop-color="#fae09b"/>
        <stop offset=".5" stop-color="#c48235"/>
        <stop offset="1" stop-color="#6b3913"/>
      </linearGradient>
    </defs>
    <ellipse cx="32" cy="57" rx="17" ry="4.2" fill="#46250f" opacity=".26"/>
    <!-- Sculpted alchemical gourd decanter -->
    <path d="M25.5 14h13v6.5c4.5 3 9 6 11.5 11.5 3 6.8 2 15.5-2.5 20.2C43.5 56 38 57 32 57s-11.5-1-15.5-4.8C12 47.5 11 38.8 14 32c2.5-5.5 7-8.5 11.5-11.5z" fill="url(#dem-glass)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- Swirling potent crimson elixir -->
    <path d="M14.5 35.5q9-4.5 17.5.5t17.5-.5c2.2 10-4.2 19-17.5 19s-19.7-9-17.5-19z" fill="url(#dem-liq)"/>
    <path d="M18.5 36.2q7-3 13.5-.5t13.5-.5" fill="none" stroke="#ffbd9e" stroke-width="2" stroke-linecap="round" opacity=".82"/>
    <path d="M22 46c5 3.8 14.5 3.5 19-2" fill="none" stroke="#ff7a5c" stroke-width="1.8" stroke-linecap="round" opacity=".62"/>
    <!-- Ornate twin-horned bronze collar & crimson wax seal (replaces flat pasted crown) -->
    <path d="M21 20.5c-4-2.5-6.5-6-5.5-9.5 3.2 2.2 6.2 4 10 5h13c3.8-1 6.8-2.8 10-5 1 3.5-1.5 7-5.5 9.5l-3.5 2.5h-15z" fill="url(#dem-bronze)" stroke="#2a1509" stroke-width="2.1" stroke-linejoin="round"/>
    <circle cx="32" cy="23.5" r="4.2" fill="#d92929" stroke="#2a1509" stroke-width="1.8"/>
    <circle cx="31" cy="22.5" r="1.2" fill="#ffbe9e"/>
    <!-- Curved glass reflection & cork -->
    <path d="M22 28c-4.5 4.5-6.2 10.5-5.2 16.5 1.5-5 3.8-9.5 7.6-13.5z" fill="#ffffff" opacity=".68"/>
    <path d="M25.2 6.8h13.6l-1.2 7.5H26.4z" fill="#c98944" stroke="#2a1509" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="23" y="13.5" width="18" height="4" rx="1.8" fill="#8f5425" stroke="#2a1509" stroke-width="2"/>
  `,

  dashJuice: `
    <defs>
      <linearGradient id="dsh-liq" x2="0" y2="1">
        <stop stop-color="#ffeb85"/>
        <stop offset=".45" stop-color="#ff9b1f"/>
        <stop offset="1" stop-color="#c9420e"/>
      </linearGradient>
      <linearGradient id="dsh-cork" x2="0" y2="1">
        <stop stop-color="#f0d399"/>
        <stop offset=".55" stop-color="#bf803d"/>
        <stop offset="1" stop-color="#78461b"/>
      </linearGradient>
    </defs>
    <ellipse cx="31" cy="57" rx="16.5" ry="4" fill="#46250f" opacity=".24"/>
    <!-- Tilted apothecary cylinder bottle with hanging parchment neck tag (matching Image 2) -->
    <g transform="rotate(15 32 34)">
      <path d="M23.5 14h17v7.5l4.2 24.5c1 5.4-4 9.5-12.7 9.5s-13.7-4.1-12.7-9.5l4.2-24.5z" fill="#fff7df" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M20.4 31q11.6-4.2 23.2 0l2.2 14.8c1 5-4 8.2-13.8 8.2s-14.8-3.2-13.8-8.2z" fill="url(#dsh-liq)"/>
      <path d="M22.5 31q9.5-3.2 19 0" fill="none" stroke="#fff6b8" stroke-width="1.8" opacity=".85"/>
      <!-- Glowing inner energy lightning bolt -->
      <path d="M34.5 25.5L26.8 36.2h6.5l-3.4 11.2 9.8-13.2h-6.6z" fill="#fffde0" stroke="#b84a0b" stroke-width="1.2" stroke-linejoin="round"/>
      <!-- Glass specular streak & bubbles -->
      <path d="M24.2 21.5l-2.4 23" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".68"/>
      <circle cx="38" cy="46" r="1.8" fill="#fff5b5" opacity=".82"/>
      <!-- Cork & twine neck tie -->
      <path d="M25.2 7.2h13.6l-1.1 7.2H26.3z" fill="url(#dsh-cork)" stroke="#2a1509" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M22.8 16.5h18.4" stroke="#8c5425" stroke-width="3" stroke-linecap="round"/>
    </g>
    <!-- Dangling tied cream parchment label tag -->
    <path d="M39 18.5l8.5-4.5 4.2 9-8.8 4.4-4.5-3.4z" fill="#f5dca4" stroke="#2a1509" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="41.8" cy="19.6" r="1.2" fill="#5c3214"/>
  `,

  bomb: `
    <defs>
      <linearGradient id="bmb-wood" x1="0" y1="0" x2="1" y2="0">
        <stop stop-color="#693518"/>
        <stop offset=".25" stop-color="#b56934"/>
        <stop offset=".52" stop-color="#d48448"/>
        <stop offset=".8" stop-color="#87451e"/>
        <stop offset="1" stop-color="#4a210c"/>
      </linearGradient>
      <linearGradient id="bmb-iron" x1="0" y1="0" x2="1" y2="0">
        <stop stop-color="#353d45"/>
        <stop offset=".42" stop-color="#8594a1"/>
        <stop offset=".75" stop-color="#535f6b"/>
        <stop offset="1" stop-color="#2c3238"/>
      </linearGradient>
    </defs>
    <ellipse cx="32" cy="56.5" rx="18" ry="4.4" fill="#46250f" opacity=".26"/>
    <!-- Banded oak powder barrel (matching Image 2 Barrel Bomb) -->
    <path d="M17.5 18.5h29c6.6 9.6 6.6 25.4 0 35h-29c-6.6-9.6-6.6-25.4 0-35z" fill="url(#bmb-wood)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="32" cy="18.8" rx="14.5" ry="3.6" fill="#9c582b" stroke="#2a1509" stroke-width="2.2"/>
    <!-- Vertical wooden staves -->
    <path d="M23.5 21.5c-2.2 10-2.2 21 0 31M32 22v31M40.5 21.5c2.2 10 2.2 21 0 31" stroke="#47200c" stroke-width="2"/>
    <!-- Two hammered iron barrel hoops with rivets -->
    <path d="M13.5 27.5q18.5 3 37 0v5.2q-18.5 3-37 0zM13.5 40.5q18.5 3 37 0v5.2q-18.5 3-37 0z" fill="url(#bmb-iron)" stroke="#241108" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="19" cy="30.8" r="1.3" fill="#d4e0eb"/><circle cx="45" cy="30.8" r="1.3" fill="#d4e0eb"/>
    <circle cx="19" cy="43.8" r="1.3" fill="#d4e0eb"/><circle cx="45" cy="43.8" r="1.3" fill="#d4e0eb"/>
    <!-- Curved hemp fuse & sparkling burst -->
    <path d="M32 18.5c0-6.5 4.8-10.5 11.2-10.2" fill="none" stroke="#2a1509" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M32 18.5c0-6.5 4.8-10.5 11.2-10.2" fill="none" stroke="#e6ba70" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M46.5 3.8l2 4.4 4.8.8-3.6 3.2 1 4.8-4.2-2.4-4.2 2.4 1-4.8-3.6-3.2 4.8-.8z" fill="#ffeb59" stroke="#cf3b11" stroke-width="1.4" stroke-linejoin="round"/>
  `,

  antidote: `
    <defs>
      <linearGradient id="ant-liq" x2="0" y2="1">
        <stop stop-color="#9eeeff"/>
        <stop offset=".45" stop-color="#33a4eb"/>
        <stop offset="1" stop-color="#1558a6"/>
      </linearGradient>
    </defs>
    <ellipse cx="31" cy="57" rx="15" ry="3.8" fill="#46250f" opacity=".22"/>
    <!-- Tilted translucent blue curative vial (matching Image 2 Antidote) -->
    <g transform="rotate(24 32 34)">
      <path d="M23 14h18v7l3 24.5c0 5.8-5 9.2-12 9.2s-12-3.4-12-9.2l3-24.5z" fill="#ebfbff" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M20.8 31q11.2-3.5 22.4 0l1.2 14.5c0 4.8-4.4 7.8-12.4 7.8s-12.4-3-12.4-7.8z" fill="url(#ant-liq)"/>
      <path d="M22.5 31q9.5-2.8 19 0" fill="none" stroke="#d9f9ff" stroke-width="1.8" opacity=".88"/>
      <path d="M25.2 21.5l-1.2 21" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".78"/>
      <circle cx="36" cy="43" r="2" fill="#c7f5ff" opacity=".82"/>
      <circle cx="31" cy="48" r="1.3" fill="#e8fcff" opacity=".85"/>
      <path d="M25.5 7.2h13l-1 7.2h-11z" fill="#cf8f4a" stroke="#2a1509" stroke-width="2.3" stroke-linejoin="round"/>
      <rect x="22" y="13.5" width="20" height="3.8" rx="1.7" fill="#c9edf5" stroke="#2a1509" stroke-width="2"/>
    </g>
  `,

  tranq: `
    <defs>
      <radialGradient id="trq-orb" cx=".34" cy=".28" r=".72">
        <stop stop-color="#ffe6fc"/>
        <stop offset=".38" stop-color="#e372cf"/>
        <stop offset=".8" stop-color="#8c2b82"/>
        <stop offset="1" stop-color="#4f134a"/>
      </radialGradient>
    </defs>
    <ellipse cx="32" cy="56.5" rx="16.5" ry="4" fill="#46250f" opacity=".24"/>
    <!-- Hand-thrown alchemical smoke orb -->
    <circle cx="32" cy="36.5" r="17.5" fill="url(#trq-orb)" stroke="#2a1509" stroke-width="2.5"/>
    <!-- Braided hemp strap band -->
    <path d="M16 33q16 5 32 0M16 38q16 5 32 0" fill="none" stroke="#d9a157" stroke-width="2.6"/>
    <ellipse cx="25.5" cy="28" rx="5.2" ry="3" transform="rotate(-24 25.5 28)" fill="#fff5fe" opacity=".82"/>
    <rect x="26.5" y="13" width="11" height="7" rx="2" fill="#cf8f4a" stroke="#2a1509" stroke-width="2.2"/>
    <!-- Curling sleep mist puffs -->
    <path d="M39 16.5c5-5 11.5-5 14.5 0" fill="none" stroke="#f7bbf0" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="51" cy="12" r="4.2" fill="#ffe8fc" stroke="#a6529d" stroke-width="1.3"/>
    <circle cx="14.5" cy="18.5" r="3.4" fill="#f7c4f2" stroke="#a6529d" stroke-width="1.2"/>
  `,

  debuff: `
    <defs>
      <radialGradient id="dbf-pod" cx=".36" cy=".3" r=".72">
        <stop stop-color="#e8c4ff"/>
        <stop offset=".42" stop-color="#8c42cf"/>
        <stop offset=".82" stop-color="#4e1980"/>
        <stop offset="1" stop-color="#290a47"/>
      </radialGradient>
    </defs>
    <ellipse cx="32" cy="56.5" rx="15.5" ry="4" fill="#46250f" opacity=".24"/>
    <!-- Faceted corrosive Sunder Pod with glowing violet fissures -->
    <polygon points="32,12 48,22 49,42 32,55 15,42 16,22" fill="url(#dbf-pod)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M21 24l11 10 11-10M32 34v18M20 41l12-7 12 7" fill="none" stroke="#f2d6ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="32" cy="34" r="5.5" fill="#e59eff" stroke="#2a1509" stroke-width="2"/>
    <circle cx="30.5" cy="32.5" r="1.6" fill="#ffffff"/>
    <rect x="26" y="8" width="12" height="5.5" rx="2" fill="#82708f" stroke="#2a1509" stroke-width="2"/>
  `,

  scale: `
    <defs>
      <radialGradient id="scl-body" cx=".36" cy=".3" r=".72">
        <stop stop-color="#ffe68c"/>
        <stop offset=".42" stop-color="#eb782d"/>
        <stop offset=".82" stop-color="#b02b18"/>
        <stop offset="1" stop-color="#66120b"/>
      </radialGradient>
    </defs>
    <ellipse cx="32" cy="56.5" rx="15.5" ry="4" fill="#46250f" opacity=".25"/>
    <path d="M32 9c13.5 7 20.5 18 19.5 31.5-2 9-10 14-19.5 15-9.5-1-17.5-6-19.5-15-1-13.5 6-24.5 19.5-31.5z" fill="url(#scl-body)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M32 16c7.5 6 12 13.5 11 23-2 5.5-5.5 8.5-11 9.5-5.5-1-9-4-11-9.5-1-9.5 3.5-17 11-23z" fill="#ffc25c" opacity=".46"/>
    <path d="M32 22c3.8 5 6.5 10.5 5.5 17-1 3.5-2.8 5.5-5.5 6.5-2.7-1-4.5-3-5.5-6.5-1-6.5 1.7-12 5.5-17z" fill="#fff2ad" opacity=".64"/>
    <path d="M25 22c-4 6-5.5 12-4.5 18" fill="none" stroke="#fff7cc" stroke-width="1.8" opacity=".55" stroke-linecap="round"/>
  `,

  wing: `
    <defs>
      <linearGradient id="wng-body" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#f7943e"/>
        <stop offset=".48" stop-color="#bd331e"/>
        <stop offset="1" stop-color="#661310"/>
      </linearGradient>
    </defs>
    <ellipse cx="32" cy="56.5" rx="17" ry="4" fill="#46250f" opacity=".24"/>
    <path d="M10 49.5C10.5 26 24 11.5 53 9.5c-8 10.5-11.5 19.5-6.5 27-8 1-14 5-17.5 12-6-2-12.5-1-19 1z" fill="url(#wng-body)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M14 45.5c7-13.5 18.5-23.5 36-32.5M19 46.5c9-8.5 17.5-12.5 27.5-14.5M24 47.5c4-4 8.5-7 13.5-8.5" fill="none" stroke="#ffde85" stroke-width="2.3" stroke-linecap="round"/>
  `,
};

// Luminous, smooth 48x48 hand-shaded UI icons (uniform #2a1509 stroke, bright storybook highlights)
const UI_SVGS = {
  all: `
    <defs>
      <linearGradient id="ui-lf1" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#d8ff8a"/><stop offset=".48" stop-color="#69cc42"/><stop offset="1" stop-color="#297324"/>
      </linearGradient>
      <linearGradient id="ui-lf2" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#e8ffa3"/><stop offset=".5" stop-color="#8de34f"/><stop offset="1" stop-color="#3c8f2b"/>
      </linearGradient>
    </defs>
    <path d="M23 39C20 24 28 11 42 8c-1.5 14.5-7.5 24-18.5 29" fill="url(#ui-lf1)" stroke="#2a1509" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M23 39C20.5 28.5 13 19.5 6 18c3 11 9.5 18 17 21" fill="url(#ui-lf2)" stroke="#2a1509" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M23 24v18" stroke="#2a1509" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M25 27L37 15M21 29L12 22.5" stroke="#eeffb8" stroke-width="1.8" stroke-linecap="round" opacity=".88"/>
    <path d="M31 15c2.5-1.5 5-2.5 7.5-3" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity=".68"/>
  `,
  healing: `
    <defs>
      <radialGradient id="ui-hgl" cx=".34" cy=".26" r=".74">
        <stop stop-color="#f5fff9"/><stop offset=".5" stop-color="#c9f7df"/><stop offset="1" stop-color="#76bf9a"/>
      </radialGradient>
      <radialGradient id="ui-hlq" cx=".38" cy=".32" r=".72">
        <stop stop-color="#caff8f"/><stop offset=".42" stop-color="#48df6a"/><stop offset="1" stop-color="#147a36"/>
      </radialGradient>
    </defs>
    <path d="M18.5 11.5h11v5.5l8.8 7.5c2.4 3 3.2 7.5 1.8 11.8-1.8 5.2-7.5 8-16.1 8s-14.3-2.8-16.1-8c-1.4-4.3-.6-8.8 1.8-11.8L18.5 17z" fill="url(#ui-hgl)" stroke="#2a1509" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M10.5 28.5q7-4 13.5-.2t13.5-.2c1 7.6-4.5 14-13.5 14s-14.5-6.4-13.5-13.6z" fill="url(#ui-hlq)"/>
    <path d="M13.5 29q5.5-2.8 10.5-.5t10.5-.2" fill="none" stroke="#ecffbf" stroke-width="1.9" stroke-linecap="round" opacity=".9"/>
    <path d="M17 19c-4.2 3.8-6.4 8.4-5.8 14.2 1.2-4.4 3.8-8.2 7.6-11.2z" fill="#ffffff" opacity=".82"/>
    <circle cx="29" cy="35" r="2" fill="#e6ffba" opacity=".9"/>
    <path d="M18 5.5h12l-1 6.2H19z" fill="#e0a458" stroke="#2a1509" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="16" y="10.8" width="16" height="3.8" rx="1.8" fill="#c7f0dc" stroke="#2a1509" stroke-width="2"/>
  `,
  trap: `
    <defs>
      <linearGradient id="ui-tp" x2="0" y2="1">
        <stop stop-color="#f5f9fa"/><stop offset=".55" stop-color="#b4c3cc"/><stop offset="1" stop-color="#61737d"/>
      </linearGradient>
      <linearGradient id="ui-tb" x2="0" y2="1">
        <stop stop-color="#ffffd9"/><stop offset=".4" stop-color="#ffe74a"/><stop offset="1" stop-color="#eb9414"/>
      </linearGradient>
    </defs>
    <ellipse cx="24" cy="23" rx="14" ry="15" fill="#fff280" opacity=".24"/>
    <polygon points="6.5,36 16,27 32,27 41.5,36 33.5,42.5 14.5,42.5" fill="url(#ui-tp)" stroke="#2a1509" stroke-width="2.3" stroke-linejoin="round"/>
    <polygon points="13,35.5 19,30 29,30 35,35.5 30,39.5 18,39.5" fill="#3a525e" stroke="#2a1509" stroke-width="1.8"/>
    <path d="M28.5 5.5L13.5 24h9.5l-4.5 13.5L35.5 18h-9.5z" fill="url(#ui-tb)" stroke="#2a1509" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M26 10.5L18.5 21.5h6.5l-2 8.2L31 19.8h-6.5z" fill="#ffffff" opacity=".82"/>
    <path d="M8.5 17l5.5 3.5M39.5 17L34 20.5M10 26.5l5-1M38 26.5l-5-1" stroke="#ffe14a" stroke-width="2.3" stroke-linecap="round"/>
  `,
  buff: `
    <defs>
      <radialGradient id="ui-bf" cx=".38" cy=".34" r=".66">
        <stop stop-color="#ffffff"/><stop offset=".35" stop-color="#fff9bd"/><stop offset=".72" stop-color="#ffd23d"/><stop offset="1" stop-color="#cf7612"/>
      </radialGradient>
    </defs>
    <circle cx="24" cy="24" r="18" fill="#ffe980" opacity=".28"/>
    <g fill="#ffda47" stroke="#2a1509" stroke-width="2.1" stroke-linejoin="round">
      <polygon points="24,4 27.6,13.5 20.4,13.5"/><polygon points="24,44 27.6,34.5 20.4,34.5"/>
      <polygon points="4,24 13.5,20.4 13.5,27.6"/><polygon points="44,24 34.5,20.4 34.5,27.6"/>
      <polygon points="9.8,9.8 18.2,14.5 14.5,18.2"/><polygon points="38.2,9.8 33.5,18.2 29.8,14.5"/>
      <polygon points="9.8,38.2 14.5,29.8 18.2,33.5"/><polygon points="38.2,38.2 29.8,33.5 33.5,29.8"/>
    </g>
    <circle cx="24" cy="24" r="10.2" fill="url(#ui-bf)" stroke="#2a1509" stroke-width="2.4"/>
    <ellipse cx="20.8" cy="20.4" rx="3.4" ry="2.2" transform="rotate(-28 20.8 20.4)" fill="#ffffff" opacity=".92"/>
  `,
  utility: `
    <defs>
      <linearGradient id="ui-utw" x1="0" y1="0" x2="1" y2="0">
        <stop stop-color="#874820"/><stop offset=".38" stop-color="#e39252"/><stop offset=".76" stop-color="#a65a28"/><stop offset="1" stop-color="#5e2c11"/>
      </linearGradient>
    </defs>
    <path d="M14 16.5h20c4.8 7 4.8 18.5 0 25.5H14c-4.8-7-4.8-18.5 0-25.5z" fill="url(#ui-utw)" stroke="#2a1509" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M19 18v22.5M24 18v22.5M29 18v22.5" stroke="#592a10" stroke-width="1.6"/>
    <path d="M10.5 23.5q13.5 2.4 27 0v4.2q-13.5 2.4-27 0zM10.5 33q13.5 2.4 27 0v4.2q-13.5 2.4-27 0z" fill="#7d8f9c" stroke="#2a1509" stroke-width="2"/>
    <path d="M24 16.5c0-4.5 3.4-7.5 8.2-7.5" fill="none" stroke="#f0c778" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M35.5 4.8l1.6 3.5 3.8.6-2.8 2.6.8 3.8-3.4-2-3.4 2 .8-3.8-2.8-2.6 3.8-.6z" fill="#fff066" stroke="#d94414" stroke-width="1.3" stroke-linejoin="round"/>
  `,
  material: `
    <defs>
      <radialGradient id="ui-mat" cx=".36" cy=".3" r=".72">
        <stop stop-color="#ffef9c"/><stop offset=".4" stop-color="#f78534"/><stop offset=".85" stop-color="#b82c18"/><stop offset="1" stop-color="#6b120b"/>
      </radialGradient>
    </defs>
    <path d="M24 6.5c10.5 5.5 16 14 15 24.5-1.5 7-7.5 11-15 12-7.5-1-13.5-5-15-12-1-10.5 4.5-19 15-24.5z" fill="url(#ui-mat)" stroke="#2a1509" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M24 13c5.8 4.5 9 10.5 8.2 17.5-1.4 4.2-4 6.5-8.2 7.2-4.2-.7-6.8-3-8.2-7.2-.8-7 2.4-13 8.2-17.5z" fill="#ffcf6b" opacity=".52"/>
    <path d="M18.5 16.5c-3 4.5-4.2 9.5-3.4 14" fill="none" stroke="#fff9d1" stroke-width="1.8" stroke-linecap="round" opacity=".72"/>
  `,
  coin: `
    <defs>
      <radialGradient id="ui-coin" cx=".34" cy=".28" r=".72">
        <stop stop-color="#fffad1"/>
        <stop offset=".38" stop-color="#ffd54d"/>
        <stop offset=".82" stop-color="#d68b1c"/>
        <stop offset="1" stop-color="#8c4e0d"/>
      </radialGradient>
    </defs>
    <circle cx="24" cy="24" r="18" fill="url(#ui-coin)" stroke="#2a1509" stroke-width="2.5"/>
    <circle cx="24" cy="24" r="12.2" fill="none" stroke="#b36814" stroke-width="2"/>
    <path d="M24 15.5v17M20 19.5h8M20 28.5h8" stroke="#96500c" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="18" cy="17" rx="3" ry="1.8" transform="rotate(-30 18 17)" fill="#ffffff" opacity=".8"/>
  `,
  tag: `
    <path d="M8.5 22.5L22.5 8.5h16V24L24 38.5z" fill="#f2d8a2" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M13 22.5L24 11.5h10.5" fill="none" stroke="#fff7df" stroke-width="1.8" opacity=".76"/>
    <circle cx="31" cy="16.5" r="3.2" fill="#593218" stroke="#2a1509" stroke-width="1.5"/>
  `,
  pouch: `
    <defs>
      <radialGradient id="ui-pch" cx=".35" cy=".3" r=".72">
        <stop stop-color="#e8b376"/>
        <stop offset=".48" stop-color="#b8763e"/>
        <stop offset=".88" stop-color="#78441c"/>
        <stop offset="1" stop-color="#4d280e"/>
      </radialGradient>
    </defs>
    <!-- Ruffled gathered leather pouch crown -->
    <path d="M16 9.5c2.8 3.2 5.4 4.8 8 4.8s5.2-1.6 8-4.8l-2.5 8.5h-11z" fill="#c9894b" stroke="#2a1509" stroke-width="2.3" stroke-linejoin="round"/>
    <!-- Plump rounded pouch belly -->
    <path d="M17.5 17.5h13l2 4.8c6.2 4.4 7.5 12.8 4.4 19.2-3 2.8-22.8 2.8-25.8 0-3.1-6.4-1.8-14.8 4.4-19.2z" fill="url(#ui-pch)" stroke="#2a1509" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- Golden drawstring cord & hanging knot -->
    <path d="M15.5 19.2q8.5 2.5 17 0" fill="none" stroke="#fce08b" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M24 20.5l3.5 5.5M24 20.5l-2.5 5" stroke="#e6b65c" stroke-width="1.8" stroke-linecap="round"/>
    <!-- Soft leather crease & warm catchlight -->
    <path d="M17.5 25c-2.2 3.8-2.8 8.2-2 11.8" fill="none" stroke="#f7d5a6" stroke-width="2" opacity=".66" stroke-linecap="round"/>
    <path d="M29 26c1.5 3.2 2 6.8 1.5 10.5" fill="none" stroke="#4f270e" stroke-width="1.5" opacity=".45" stroke-linecap="round"/>
  `,
};

export function itemIconSvg(icon, size = 64) {
  const body = ITEM_SVGS[icon] ?? ITEM_SVGS.potion;
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">${uniqueSvg(body)}</svg>`;
}

export function uiIconSvg(name, size = 24) {
  const body = UI_SVGS[name] ?? UI_SVGS.all;
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${uniqueSvg(body)}</svg>`;
}
