export type OutputFormat = "svg-css" | "svg-only";

export type TransformOptions = {
  iconName: string;
  size: number;
  strokeWidth: number;
  classPrefix: string;
  nonScalingStroke: boolean;
  format: OutputFormat;
};

const SHAPE_TAGS = new Set([
  "path",
  "line",
  "polyline",
  "polygon",
  "circle",
  "ellipse",
  "rect",
]);

function sanitizeClassPrefix(prefix: string): string {
  const trimmed = prefix.trim() || "icon";
  return trimmed.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9_-]/g, "");
}

function iconClassName(prefix: string, iconName: string): string {
  return `${prefix}-${iconName}`;
}

function applyNonScalingStroke(svg: SVGSVGElement): void {
  for (const el of svg.querySelectorAll("*")) {
    const tag = el.tagName.toLowerCase();
    if (SHAPE_TAGS.has(tag)) {
      el.setAttribute("vector-effect", "non-scaling-stroke");
    }
  }
}

function serializeSvg(svg: SVGSVGElement): string {
  return new XMLSerializer().serializeToString(svg);
}

export function transformSvg(
  rawSvg: string,
  options: TransformOptions
): { svgMarkup: string; embedCode: string } {
  const {
    iconName,
    size,
    strokeWidth,
    classPrefix: rawPrefix,
    nonScalingStroke,
    format,
  } = options;

  const classPrefix = sanitizeClassPrefix(rawPrefix);
  const specificClass = iconClassName(classPrefix, iconName);

  const doc = new DOMParser().parseFromString(rawSvg, "image/svg+xml");
  const parseError = doc.querySelector("parsererror");
  if (parseError) {
    throw new Error(`Invalid SVG for icon "${iconName}"`);
  }

  const svg = doc.documentElement as unknown as SVGSVGElement;
  if (svg.tagName.toLowerCase() !== "svg") {
    throw new Error(`Expected <svg> root for icon "${iconName}"`);
  }

  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke-width", String(strokeWidth));
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", `${classPrefix} ${specificClass}`);

  if (nonScalingStroke) {
    applyNonScalingStroke(svg);
  } else {
    for (const el of svg.querySelectorAll("[vector-effect]")) {
      el.removeAttribute("vector-effect");
    }
  }

  const svgMarkup = serializeSvg(svg);

  if (format === "svg-only") {
    return { svgMarkup, embedCode: svgMarkup };
  }

  const css = [
    `.${specificClass} { width: ${size}px; height: ${size}px; }`,
    `.${specificClass} path { stroke-width: ${strokeWidth}; }`,
  ].join("\n");

  const embedCode = `${svgMarkup}\n<style>\n${css}\n</style>`;

  return { svgMarkup, embedCode };
}
