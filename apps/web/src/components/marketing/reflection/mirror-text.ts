/** Water squeezes what stands above it. */
const SQUEEZE = 0.88;
const TINT_ALPHA = 0.35;
const NEAR_ALPHA = 0.5;

interface TextLine {
  left: number;
  text: string;
  /** Distance from the bottom of the box to the middle of the line. */
  up: number;
}

function wordsOf(source: HTMLElement) {
  const words: { bounds: DOMRect; text: string }[] = [];
  const nodes = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
    for (const word of (node.textContent ?? "").matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      words.push({ bounds: range.getBoundingClientRect(), text: word[0] });
    }
  }
  return words;
}

/** Reads the words the browser laid out, line by line, relative to the box. */
function readLines(source: HTMLElement): TextLine[] {
  const box = source.getBoundingClientRect();
  const lines: TextLine[] = [];
  let lineTop = Number.NEGATIVE_INFINITY;
  for (const { bounds, text } of wordsOf(source)) {
    const line = lines.at(-1);
    if (line && Math.abs(bounds.top - lineTop) < bounds.height / 2) {
      line.text += ` ${text}`;
    } else {
      lineTop = bounds.top;
      lines.push({
        left: bounds.left - box.left,
        text,
        up: box.bottom - (bounds.top + bounds.height / 2),
      });
    }
  }
  return lines;
}

interface MirrorOptions {
  height: number;
  ratio: number;
  source: HTMLElement;
  width: number;
}

/** Draws the heading upside down, tinted by the water and fading with depth. */
export function createMirrorImage({
  height,
  ratio,
  source,
  width,
}: MirrorOptions) {
  const image = document.createElement("canvas");
  image.width = Math.round(width * ratio);
  image.height = Math.round(height * ratio);
  const context = image.getContext("2d");
  if (!context) {
    return null;
  }
  const style = getComputedStyle(source);
  context.scale(ratio, ratio * SQUEEZE);
  context.scale(1, -1);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.letterSpacing = style.letterSpacing;
  context.textBaseline = "middle";
  context.fillStyle = style.color;
  for (const line of readLines(source)) {
    context.fillText(line.text, line.left, -line.up);
  }

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.globalCompositeOperation = "source-atop";
  context.globalAlpha = TINT_ALPHA;
  context.fillStyle = style.getPropertyValue("--olive");
  context.fillRect(0, 0, width, height);

  const fade = context.createLinearGradient(0, 0, 0, height);
  fade.addColorStop(0, `rgb(0 0 0 / ${NEAR_ALPHA})`);
  fade.addColorStop(1, "rgb(0 0 0 / 0)");
  context.globalCompositeOperation = "destination-in";
  context.globalAlpha = 1;
  context.fillStyle = fade;
  context.fillRect(0, 0, width, height);
  return image;
}
