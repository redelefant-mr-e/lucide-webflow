import "./styles.css";
import {
  LUCIDE_VERSION,
  fetchIconSvg,
  loadIconRegistry,
  searchIcons,
  type IconEntry,
} from "./lucide";
import { transformSvg, type OutputFormat } from "./webflow";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

const searchInput = $<HTMLInputElement>("search");
const sizeSlider = $<HTMLInputElement>("size-slider");
const sizeInput = $<HTMLInputElement>("size-input");
const sizeValue = $<HTMLSpanElement>("size-value");
const strokeSlider = $<HTMLInputElement>("stroke-slider");
const strokeInput = $<HTMLInputElement>("stroke-input");
const strokeValue = $<HTMLSpanElement>("stroke-value");
const classPrefixInput = $<HTMLInputElement>("class-prefix");
const nonScalingStrokeInput = $<HTMLInputElement>("non-scaling-stroke");
const formatRadios = document.querySelectorAll<HTMLInputElement>(
  'input[name="format"]'
);
const copyBtn = $<HTMLButtonElement>("copy-btn");
const loadStatus = $<HTMLParagraphElement>("load-status");
const versionBadge = $<HTMLSpanElement>("version-badge");
const gridCount = $<HTMLParagraphElement>("grid-count");
const iconGrid = $<HTMLDivElement>("icon-grid");
const previewWrap = $<HTMLDivElement>("preview-wrap");
const outputCode = $<HTMLTextAreaElement>("output-code");

let selectedIcon: string | null = null;
let rawSvgCache: string | null = null;
let filteredIcons: IconEntry[] = [];
let updateTimer: ReturnType<typeof setTimeout> | null = null;
let gridGeneration = 0;

const THUMB_SIZE = 20;
const THUMB_STROKE = 1.5;
const MAX_CONCURRENT_THUMBS = 8;

const thumbQueue: Array<() => void> = [];
let thumbActive = 0;
let thumbObserver: IntersectionObserver | null = null;

function debounceUpdate(fn: () => void, ms = 50): void {
  if (updateTimer) clearTimeout(updateTimer);
  updateTimer = setTimeout(fn, ms);
}

function getFormat(): OutputFormat {
  const checked = document.querySelector<HTMLInputElement>(
    'input[name="format"]:checked'
  );
  return checked?.value === "svg-only" ? "svg-only" : "svg-css";
}

function getSize(): number {
  return clamp(Number(sizeInput.value) || 24, 12, 96);
}

function getStrokeWidth(): number {
  return clamp(Number(strokeInput.value) || 2, 0.5, 4);
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function syncSizeUI(): void {
  const size = getSize();
  sizeSlider.value = String(size);
  sizeInput.value = String(size);
  sizeValue.textContent = `${size}px`;
}

function syncStrokeUI(): void {
  const stroke = getStrokeWidth();
  strokeSlider.value = String(stroke);
  strokeInput.value = String(stroke);
  strokeValue.textContent = String(stroke);
}

function renderGrid(icons: IconEntry[]): void {
  const gen = ++gridGeneration;
  thumbQueue.length = 0;

  gridCount.textContent = `${icons.length} icon${icons.length === 1 ? "" : "s"}`;
  iconGrid.innerHTML = "";

  const fragment = document.createDocumentFragment();

  for (const entry of icons) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-card";
    btn.role = "option";
    btn.dataset.name = entry.name;
    btn.title = entry.name;
    btn.setAttribute("aria-selected", String(entry.name === selectedIcon));

    if (entry.name === selectedIcon) {
      btn.classList.add("selected");
    }

    const thumb = document.createElement("div");
    thumb.className = "icon-thumb";
    thumb.setAttribute("aria-hidden", "true");

    const name = document.createElement("span");
    name.className = "icon-card-name";
    name.textContent = entry.name;

    btn.append(thumb, name);
    btn.addEventListener("click", () => selectIcon(entry.name));
    fragment.append(btn);
  }

  iconGrid.append(fragment);
  observeThumbnails(gen);
}

function observeThumbnails(gen: number): void {
  thumbObserver?.disconnect();

  thumbObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const card = entry.target as HTMLButtonElement;
        const name = card.dataset.name;
        if (!name || card.dataset.thumbLoaded === "1") continue;
        card.dataset.thumbLoaded = "pending";
        enqueueThumbnail(name, card, gen);
        thumbObserver?.unobserve(card);
      }
    },
    { root: iconGrid, rootMargin: "120px" }
  );

  iconGrid.querySelectorAll<HTMLButtonElement>(".icon-card").forEach((card) => {
    thumbObserver?.observe(card);
  });
}

function enqueueThumbnail(
  name: string,
  card: HTMLButtonElement,
  gen: number
): void {
  thumbQueue.push(() => {
    void loadThumbnail(name, card, gen);
  });
  drainThumbQueue();
}

function drainThumbQueue(): void {
  while (thumbActive < MAX_CONCURRENT_THUMBS && thumbQueue.length > 0) {
    const job = thumbQueue.shift();
    if (!job) break;
    thumbActive++;
    job();
  }
}

function finishThumbJob(): void {
  thumbActive--;
  drainThumbQueue();
}

async function loadThumbnail(
  name: string,
  card: HTMLButtonElement,
  gen: number
): Promise<void> {
  try {
    const raw = await fetchIconSvg(name);
    if (gen !== gridGeneration) return;

    const { svgMarkup } = transformSvg(raw, {
      iconName: name,
      size: THUMB_SIZE,
      strokeWidth: THUMB_STROKE,
      classPrefix: "icon",
      nonScalingStroke: false,
      format: "svg-only",
    });

    if (gen !== gridGeneration || card.dataset.name !== name) return;

    const thumb = card.querySelector(".icon-thumb");
    if (thumb) thumb.innerHTML = svgMarkup;
    card.dataset.thumbLoaded = "1";
  } catch {
    if (gen === gridGeneration) {
      card.dataset.thumbLoaded = "error";
    }
  } finally {
    finishThumbJob();
  }
}

async function selectIcon(name: string): Promise<void> {
  selectedIcon = name;
  copyBtn.disabled = true;
  outputCode.value = "Loading…";
  previewWrap.innerHTML = '<p class="empty-state">Loading…</p>';

  iconGrid.querySelectorAll(".icon-card").forEach((el) => {
    const card = el as HTMLButtonElement;
    const isSelected = card.dataset.name === name;
    card.classList.toggle("selected", isSelected);
    card.setAttribute("aria-selected", String(isSelected));
  });

  try {
    rawSvgCache = await fetchIconSvg(name);
    updateOutput();
    copyBtn.disabled = false;
  } catch (err) {
    rawSvgCache = null;
    const msg = err instanceof Error ? err.message : "Failed to load icon";
    previewWrap.innerHTML = `<p class="empty-state">${msg}</p>`;
    outputCode.value = "";
    loadStatus.textContent = msg;
    loadStatus.classList.add("error");
  }
}

function updateOutput(): void {
  if (!selectedIcon || !rawSvgCache) return;

  try {
    const { svgMarkup, embedCode } = transformSvg(rawSvgCache, {
      iconName: selectedIcon,
      size: getSize(),
      strokeWidth: getStrokeWidth(),
      classPrefix: classPrefixInput.value,
      nonScalingStroke: nonScalingStrokeInput.checked,
      format: getFormat(),
    });

    previewWrap.innerHTML = svgMarkup;
    outputCode.value = embedCode;
    loadStatus.textContent = "";
    loadStatus.classList.remove("error");
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Transform failed";
    previewWrap.innerHTML = `<p class="empty-state">${msg}</p>`;
    outputCode.value = "";
    loadStatus.textContent = msg;
    loadStatus.classList.add("error");
  }
}

function applySearch(): void {
  filteredIcons = searchIcons(searchInput.value);
  renderGrid(filteredIcons);
}

async function copyEmbedCode(): Promise<void> {
  const code = outputCode.value;
  if (!code) return;

  try {
    await navigator.clipboard.writeText(code);
    const prev = copyBtn.textContent;
    copyBtn.textContent = "Copied!";
    setTimeout(() => {
      copyBtn.textContent = prev;
    }, 1500);
  } catch {
    outputCode.select();
    document.execCommand("copy");
    copyBtn.textContent = "Copied!";
    setTimeout(() => {
      copyBtn.textContent = "Copy embed code";
    }, 1500);
  }
}

function bindControls(): void {
  searchInput.addEventListener("input", () => {
    applySearch();
  });

  const onSizeChange = (fromSlider: boolean) => {
    if (fromSlider) {
      sizeInput.value = sizeSlider.value;
    } else {
      sizeSlider.value = sizeInput.value;
    }
    syncSizeUI();
    debounceUpdate(updateOutput);
  };

  sizeSlider.addEventListener("input", () => onSizeChange(true));
  sizeInput.addEventListener("input", () => onSizeChange(false));

  const onStrokeChange = (fromSlider: boolean) => {
    if (fromSlider) {
      strokeInput.value = strokeSlider.value;
    } else {
      strokeSlider.value = strokeInput.value;
    }
    syncStrokeUI();
    debounceUpdate(updateOutput);
  };

  strokeSlider.addEventListener("input", () => onStrokeChange(true));
  strokeInput.addEventListener("input", () => onStrokeChange(false));

  classPrefixInput.addEventListener("input", () => debounceUpdate(updateOutput));
  nonScalingStrokeInput.addEventListener("change", updateOutput);

  formatRadios.forEach((radio) => {
    radio.addEventListener("change", updateOutput);
  });

  copyBtn.addEventListener("click", copyEmbedCode);
}

async function init(): Promise<void> {
  versionBadge.textContent = `Lucide v${LUCIDE_VERSION}`;
  loadStatus.textContent = "Loading icon registry…";

  bindControls();
  syncSizeUI();
  syncStrokeUI();

  try {
    await loadIconRegistry();
    filteredIcons = searchIcons("");
    applySearch();
    loadStatus.textContent = `${filteredIcons.length} icons ready`;
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to load icon registry";
    loadStatus.textContent = msg;
    loadStatus.classList.add("error");
    gridCount.textContent = "Registry unavailable";
  }
}

init();
