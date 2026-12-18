import { createRequire } from 'node:module';
import PDFDocument from 'pdfkit';
import { APP_NAME } from '@meridian/shared';

/**
 * Draws a certificate as a PDF (the PDF adapter, ARCHITECTURE.md §11). PDFKit writes the file
 * from drawing commands: rectangles, lines, text at positions. A4 landscape: 842 × 595 points
 * (a point is 1/72 of an inch).
 */

const require = createRequire(import.meta.url);
const fontFile = (pkg: string, file: string) => require.resolve(`@fontsource/${pkg}/files/${file}`);

/**
 * The fonts come split by alphabet, so each piece of text uses the font that has its letters:
 * basic Latin, extended Latin (ā, ł, ő…) or Devanagari (Hindi, Marathi…).
 */
const FONTS = {
  latin: {
    regular: fontFile('plus-jakarta-sans', 'plus-jakarta-sans-latin-400-normal.woff'),
    bold: fontFile('plus-jakarta-sans', 'plus-jakarta-sans-latin-700-normal.woff'),
    heavy: fontFile('plus-jakarta-sans', 'plus-jakarta-sans-latin-800-normal.woff'),
  },
  latinExt: {
    regular: fontFile('plus-jakarta-sans', 'plus-jakarta-sans-latin-ext-400-normal.woff'),
    bold: fontFile('plus-jakarta-sans', 'plus-jakarta-sans-latin-ext-700-normal.woff'),
    heavy: fontFile('plus-jakarta-sans', 'plus-jakarta-sans-latin-ext-800-normal.woff'),
  },
  devanagari: {
    regular: fontFile('noto-sans-devanagari', 'noto-sans-devanagari-devanagari-400-normal.woff'),
    bold: fontFile('noto-sans-devanagari', 'noto-sans-devanagari-devanagari-700-normal.woff'),
    heavy: fontFile('noto-sans-devanagari', 'noto-sans-devanagari-devanagari-700-normal.woff'),
  },
} as const;
type Script = keyof typeof FONTS;
type Weight = 'regular' | 'bold' | 'heavy';

function scriptOf(char: string): Script {
  const cp = char.codePointAt(0)!;
  if (
    (cp >= 0x0900 && cp <= 0x097f) ||
    (cp >= 0xa8e0 && cp <= 0xa8ff) ||
    cp === 0x200c ||
    cp === 0x200d
  )
    return 'devanagari';
  if (
    (cp >= 0x0100 && cp <= 0x024f) ||
    (cp >= 0x1e00 && cp <= 0x1eff) ||
    (cp >= 0x20a0 && cp <= 0x20c0) ||
    (cp >= 0x2c60 && cp <= 0x2c7f) ||
    (cp >= 0xa720 && cp <= 0xa7ff)
  )
    return 'latinExt';
  return 'latin';
}

/** Splits text into runs that each need one font. Spaces join the run before them. */
function runsOf(text: string): { script: Script; text: string }[] {
  const runs: { script: Script; text: string }[] = [];
  for (const char of text) {
    const last = runs.at(-1);
    const script = char === ' ' && last ? last.script : scriptOf(char);
    if (last?.script === script) last.text += char;
    else runs.push({ script, text: char });
  }
  return runs;
}

/**
 * Latin text without ligatures (when "fi" is drawn as one joined shape, PDF readers copy it
 * as "f"). PDFKit passes this object straight to its font engine; its type list is narrower.
 */
const LATIN_FEATURES = { features: { liga: false, clig: false } as never };

const COLORS = {
  bg: '#F4F6FB',
  surface: '#FFFFFF',
  ink: '#0F1430',
  muted: '#565D78',
  line: '#E4E7F0',
  accent: '#FFB21E',
  accentText: '#4338CA',
  accentSoft: '#EEF0FF',
  indigo: '#4F46E5',
  indigoDeep: '#1E1B4B',
};

export interface CertificatePdfInput {
  code: string;
  learnerName: string;
  courseTitle: string;
  instructorName: string;
  issuedAt: Date;
  verifyUrl: string;
}

export function renderCertificatePdf(input: CertificatePdfInput): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    info: {
      Title: `Certificate: ${input.courseTitle}`,
      Author: APP_NAME,
      Subject: `Certificate ${input.code}`,
    },
  });
  for (const [script, weights] of Object.entries(FONTS)) {
    for (const [weight, path] of Object.entries(weights))
      doc.registerFont(`${script}-${weight}`, path);
  }

  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const W = doc.page.width;
  const H = doc.page.height;

  const widthOf = (text: string, size: number, weight: Weight) =>
    runsOf(text).reduce((sum, run) => {
      doc.font(`${run.script}-${weight}`).fontSize(size);
      return sum + doc.widthOfString(run.text, run.script !== 'devanagari' ? LATIN_FEATURES : {});
    }, 0);

  /** One line of text, built from font runs, placed at x (left) and y (top). */
  const drawLine = (
    text: string,
    x: number,
    y: number,
    size: number,
    weight: Weight,
    color: string,
  ) => {
    let cursor = x;
    for (const run of runsOf(text)) {
      doc.font(`${run.script}-${weight}`).fontSize(size).fillColor(color);
      // Latin: no ligatures ("fi" drawn as one shape), so copied text stays "certifies".
      // Devanagari keeps its default features: it needs them to join letters correctly.
      doc.text(run.text, cursor, y, {
        lineBreak: false,
        ...(run.script !== 'devanagari' && LATIN_FEATURES),
      });
      cursor += doc.widthOfString(run.text, run.script !== 'devanagari' ? LATIN_FEATURES : {});
    }
  };

  /** Centered text, wrapped onto at most `maxLines` lines; shrinks until it fits. */
  const drawCentered = (
    text: string,
    y: number,
    opts: {
      size: number;
      minSize: number;
      weight: Weight;
      color: string;
      maxWidth: number;
      maxLines: number;
    },
  ): number => {
    let size = opts.size;
    let lines: string[] = [];
    for (; size >= opts.minSize; size -= 1) {
      lines = [];
      let current = '';
      for (const word of text.split(/\s+/)) {
        const next = current ? `${current} ${word}` : word;
        if (current && widthOf(next, size, opts.weight) > opts.maxWidth) {
          lines.push(current);
          current = word;
        } else current = next;
      }
      lines.push(current);
      if (
        lines.length <= opts.maxLines &&
        lines.every((l) => widthOf(l, size, opts.weight) <= opts.maxWidth)
      )
        break;
    }
    const lineHeight = size * 1.25;
    lines.slice(0, opts.maxLines).forEach((line, i) => {
      drawLine(
        line,
        (W - widthOf(line, size, opts.weight)) / 2,
        y + i * lineHeight,
        size,
        opts.weight,
        opts.color,
      );
    });
    return y + Math.min(lines.length, opts.maxLines) * lineHeight;
  };

  // ─── Background and card ───
  doc.rect(0, 0, W, H).fill(COLORS.bg);
  doc.roundedRect(28, 28, W - 56, H - 56, 18).fillAndStroke(COLORS.surface, COLORS.line);

  // A quiet horizon motif in the corner, echoing the logo and the course covers.
  doc.save();
  doc.roundedRect(28, 28, W - 56, H - 56, 18).clip();
  for (const r of [45, 80, 115]) {
    doc
      .circle(W - 28, H - 28, r)
      .lineWidth(1.2)
      .strokeColor(COLORS.accentSoft)
      .stroke();
  }
  doc.restore();
  doc.rect(28, 28, 8, H - 56).fill(COLORS.accent); // saffron edge, like the "current page" bar

  // ─── Logo: the same drawing as the site's logo and favicon (64-unit grid, scaled) ───
  const lx = 72;
  const ly = 66;
  doc.save();
  doc.translate(lx, ly).scale(30 / 64);
  const tile = doc.linearGradient(0, 0, 64, 64);
  tile.stop(0, COLORS.indigo).stop(1, COLORS.indigoDeep);
  doc.roundedRect(0, 0, 64, 64, 15).fill(tile);
  doc.circle(32, 19.5, 7.5).fill(COLORS.accent);
  doc.path('M30.5 48.5C25 44.6 18 43.2 10.5 44V30.5C18 29.4 25 31 30.5 35z').fill('#FFFFFF');
  doc
    .path('M33.5 48.5C39 44.6 46 43.2 53.5 44V30.5C46 29.4 39 31 33.5 35z')
    .fillOpacity(0.8)
    .fill('#FFFFFF');
  doc.fillOpacity(1);
  doc
    .moveTo(32, 30.5)
    .lineTo(32, 49)
    .lineWidth(2.4)
    .lineCap('round')
    .strokeColor(COLORS.accent)
    .stroke();
  doc.restore();
  drawLine(APP_NAME, lx + 40, ly + 6, 16, 'bold', COLORS.ink);

  const codeLabel = `Certificate no. ${input.code}`;
  drawLine(
    codeLabel,
    W - 72 - widthOf(codeLabel, 9, 'regular'),
    ly + 10,
    9,
    'regular',
    COLORS.muted,
  );

  // ─── The statement ───
  let y = 158;
  doc.font('latin-bold').fontSize(11).fillColor(COLORS.accentText);
  doc.text('CERTIFICATE OF COMPLETION', 0, y, {
    width: W,
    align: 'center',
    characterSpacing: 2.5,
    ...LATIN_FEATURES,
  });
  y += 38;
  y = drawCentered('This certifies that', y, {
    size: 13,
    minSize: 13,
    weight: 'regular',
    color: COLORS.muted,
    maxWidth: 640,
    maxLines: 1,
  });
  y = drawCentered(input.learnerName, y + 12, {
    size: 40,
    minSize: 22,
    weight: 'heavy',
    color: COLORS.ink,
    maxWidth: 640,
    maxLines: 1,
  });
  doc.roundedRect(W / 2 - 32, y + 10, 64, 4, 2).fill(COLORS.accent);
  y = drawCentered('has successfully completed the course', y + 32, {
    size: 13,
    minSize: 13,
    weight: 'regular',
    color: COLORS.muted,
    maxWidth: 640,
    maxLines: 1,
  });
  drawCentered(input.courseTitle, y + 10, {
    size: 24,
    minSize: 16,
    weight: 'bold',
    color: COLORS.ink,
    maxWidth: 620,
    maxLines: 2,
  });

  // ─── Details row ───
  const rowY = H - 150;
  doc
    .moveTo(72, rowY - 22)
    .lineTo(W - 72, rowY - 22)
    .lineWidth(1)
    .strokeColor(COLORS.line)
    .stroke();
  const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(
    input.issuedAt,
  );
  const columns = [
    { label: 'Instructor', value: input.instructorName, x: 72 },
    { label: 'Date', value: date, x: 330 },
    { label: 'Check this certificate', value: input.verifyUrl, x: 520 },
  ];
  for (const col of columns) {
    drawLine(col.label.toUpperCase(), col.x, rowY, 8, 'bold', COLORS.muted);
    const size = col.value.length > 40 ? 9 : 12;
    drawLine(col.value, col.x, rowY + 16, size, 'bold', COLORS.ink);
  }
  doc.link(520, rowY + 14, W - 72 - 520, 18, input.verifyUrl);

  doc.end();
  return done;
}
