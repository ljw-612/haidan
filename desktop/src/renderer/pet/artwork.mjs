import { OUTLINE } from './outline.mjs'

const width = 1097
const scale = 240 / width
const asset = name => new URL('../../../assets/pet/' + name, import.meta.url).href

function eye(name, left, top, right, bottom) {
  return `<g transform="translate(${left * scale} ${top * scale})"><image
    class="hd-eye" href="${asset('eye-' + name + '.png')}"
    width="${(right - left) * scale}" height="${(bottom - top) * scale}"/></g>`
}

export function buildUrchin(svg) {
  // All three raster layers come from the approved cutout. At rest they
  // reconstruct it exactly, including the original face, texture and spines.
  svg.innerHTML = `
    <image class="hd-reference" href="${asset('body.png')}" width="240" height="${1088 * scale}"/>
    ${eye('left', 453, 215, 514, 277)}
    ${eye('right', 658, 235, 722, 294)}
    <path class="hd-art-hit" d="${OUTLINE}" fill="transparent"/>
    <g class="hd-water-effects" aria-hidden="true">
      <path class="hd-reminder-drop" d="M36 104 C28 115 26 119 26 123 A10 10 0 0 0 46 123 C46 119 44 115 36 104Z"/>
      <path class="hd-sip-drop" d="M142 126 C137 133 136 135 136 138 A6 6 0 0 0 148 138 C148 135 147 133 142 126Z"/>
    </g>`
  return {
    eyes: [...svg.querySelectorAll('.hd-eye')],
    sip: svg.querySelector('.hd-sip-drop'),
    reminder: svg.querySelector('.hd-reminder-drop'),
  }
}
