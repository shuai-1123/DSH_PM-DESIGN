// PM Design: give Axure text widgets room for font substitution and line boxes.
export function fitAxureTextBox({ textRect, elementRect, fontSize, lineHeight, lineCount = 1, singleLineControl = false }) {
  const leading = Math.max(lineHeight, fontSize * 1.5);
  const minimumHeight = Math.ceil(leading * Math.max(1, lineCount) + 4);
  const height = Math.max(Math.ceil(textRect.height), minimumHeight);
  // Single-line native controls align against the whole control, not its top padding.
  const centerY = singleLineControl
    ? elementRect.y + elementRect.height / 2
    : textRect.y + textRect.height / 2;
  const y = singleLineControl || lineCount === 1
    ? centerY - height / 2
    : textRect.y;
  return { ...textRect, y: Math.round(y * 100) / 100, height };
}

// Axure and browser font metrics differ even for the same font. Always reserve
// slack for a rendered single line, including when its DOM range equals the
// canvas measurement exactly. Keep the existing alignment anchor fixed.
export function reserveAxureSingleLineWidth(rect, measuredWidth, fontSize, alignment = 0) {
  if (!Number.isFinite(measuredWidth) || measuredWidth <= 0) return rect;
  const slack = Math.max(6, fontSize * 0.5, measuredWidth * 0.04);
  const width = Math.max(Math.ceil(rect.width), Math.ceil(measuredWidth + slack));
  const delta = width - rect.width;
  const x = rect.x - (alignment === 1 ? delta / 2 : alignment === 2 ? delta : 0);
  return { ...rect, x: Math.round(x * 1000) / 1000, width };
}

// CSS clipping hides accessibility-only labels without display:none. Axure
// has no equivalent legacy CSS clip, so do not turn these into visible widgets.
export function isFullyClippedForAxure(style) {
  const clip = String(style.clip || '').match(/^rect\(([^)]+)\)$/i);
  if (clip && ['absolute', 'fixed'].includes(style.position)) {
    const values = clip[1].trim().split(/[,\s]+/);
    if (values.length === 4 && values.every(value => /^-?(?:\d*\.)?\d+(?:px)?$/.test(value))) {
      const [top,right,bottom,left] = values.map(parseFloat);
      if (right <= left || bottom <= top) return true;
    }
  }
  const inset = String(style.clipPath || '').match(/^inset\(\s*(\d+(?:\.\d+)?)%\s*\)$/i);
  return Boolean(inset && Number(inset[1]) >= 50);
}
