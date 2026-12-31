'use client';
import { useEffect, useRef, useState } from 'react';
import './LiquidDrag.css';

const DEFAULT_ITEMS = [
  {
    title: 'iMac G3™',
    image: 'https://reactbits.dev/assets/demo/liquid-drag/imac-g3.webp',
    background: '#b7dfe7',
    color: '#0d2630',
    imageScale: 1.22
  },
  {
    title: 'iBook G3™',
    image: 'https://reactbits.dev/assets/demo/liquid-drag/ibook.webp',
    background: '#f4d0b1',
    color: '#301c15',
    imageScale: 1.16
  },
  {
    title: 'iPod™',
    image: 'https://reactbits.dev/assets/demo/liquid-drag/ipod.webp',
    background: '#c7cfee',
    color: '#171a2a',
    imageScale: 1.16
  },
  {
    title: 'Macintosh™',
    image: 'https://reactbits.dev/assets/demo/liquid-drag/macintosh.webp',
    background: '#e8decc',
    color: '#2a231c',
    imageScale: 1.2
  }
];

const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
uniform sampler2D titleA, titleB, imageA, imageB;
uniform vec3 bgA, bgB;
uniform vec2 sizes;
uniform bool rotateImages;
uniform bool splitLayout;
uniform bool glassMode;
uniform vec3 layoutA, layoutB;
uniform vec3 effects;
uniform float aspect, progress, velocity, pointerY;

float bell(float x) { return exp(-x * x); }

vec4 layerAlpha(sampler2D tex, vec2 p, float split) {
  vec2 dx = dFdx(p), dy = dFdy(p);
  vec4 c = textureGrad(tex, p, dx, dy);
  if (split < 0.00005) return c;
  vec4 r = textureGrad(tex, p - vec2(split, 0.0), dx, dy);
  vec4 b = textureGrad(tex, p + vec2(split, 0.0), dx, dy);
  return vec4(vec3(r.r, c.g, b.b), clamp(max(max(r.a, c.a), b.a), 0.0, 1.0));
}

vec3 layer(sampler2D tex, vec2 p, float split, vec3 base) {
  vec2 dx = dFdx(p), dy = dFdy(p);
  vec4 c = textureGrad(tex, p, dx, dy);
  if (split < 0.00005) return c.rgb + base * (1.0 - c.a);
  vec4 r = textureGrad(tex, p - vec2(split, 0.0), dx, dy);
  vec4 b = textureGrad(tex, p + vec2(split, 0.0), dx, dy);
  return vec3(r.r, c.g, b.b) + base * (1.0 - vec3(r.a, c.a, b.a));
}

vec4 slide(vec2 p, float offset, vec3 bg, sampler2D title, sampler2D product, vec3 metrics, float split) {
  if (splitLayout) {
    vec2 q = vec2(p.x + offset * 0.14, p.y);
    if (glassMode) {
      return layerAlpha(product, q, split);
    }
    vec2 light = (p - vec2(0.5 - offset * 0.18, 0.28)) * vec2(aspect, 1.0);
    vec3 color = bg + 0.085 * exp(-2.3 * dot(light, light));
    return vec4(layer(product, q, split, color), 1.0);
  }
  float scale = min(1.0, aspect / 1.9);
  float unit = min(1.0, aspect * 0.8);
  vec2 light = (p - vec2(0.5 - offset * 0.2, 0.30)) * vec2(aspect, 1.0);
  vec3 color = bg + 0.094 * exp(-2.55 * dot(light, light));

  vec2 t = (p - vec2(0.5 - offset * 0.2422, 0.205 + 0.05 * (1.0 - scale) + 0.084 * abs(offset))) * vec2(aspect, 1.0);
  t.y += 0.07 * offset * t.x;
  float textWidth = min(0.26 * scale * metrics.x, 0.82 * aspect) * sizes.x;
  vec2 q = t / max(0.001, textWidth) * vec2(1.0, metrics.y) + 0.5;
  color = layer(title, q, split / max(0.001, textWidth), color);

  vec2 i = (p - vec2(0.5 - offset * 0.26, 0.59 + 0.02 * (1.0 - scale))) * vec2(aspect, 1.0);
  if (rotateImages) {
    float a = offset * 0.52;
    i = mat2(cos(a), -0.74 * sin(a), 1.35 * sin(a), cos(a)) * i;
  }
  float side = max(0.001, 1.094 * unit * sizes.y * metrics.z);
  return vec4(layer(product, i / side + 0.5, split / side, color), 1.0);
}

void main() {
  float amount = smoothstep(0.0, 0.18, min(progress, 1.0 - progress));
  float speed = clamp(velocity, -3.0, 3.0);
  float y = uv.y - pointerY;
  float bow = bell(y * 3.45);
  float curl = cos(uv.y * 6.28 - 0.45) * 0.017;
  float edge = 1.125 - 1.25 * progress + amount * (curl + 0.035 * speed - 0.185 * tanh(speed * 0.62) * bow);
  float d = uv.x - edge;
  float w = 1.0 + 0.08 * sin(uv.y * 5.4 - progress * 4.0) - 0.16 * bow;
  float x = d / w;
  float lens = bell(x * (14.0 + 2.0 * bow));
  float band = bell(x * 6.2);
  vec2 p = uv;
  p.x += (x * 1.22 * lens - 0.004 * sin(x * 48.0) * band + 0.012 * speed * band) * amount * effects.x;
  p.y += (y * 0.023 * lens + 0.013 * sin(uv.y * 7.5 + x * 21.0) * band) * amount * effects.x;
  float split = (0.006 * lens + 0.0018 * band) * effects.y * amount;
  float mixEdge = smoothstep(-0.014, 0.014, d);
  vec4 result;
  if (mixEdge < 1.0) result = slide(p, progress, bgA, titleA, imageA, layoutA, split);
  if (mixEdge > 0.0) {
    vec4 other = slide(p, progress - 1.0, bgB, titleB, imageB, layoutB, split);
    result = mixEdge == 1.0 ? other : mix(result, other, mixEdge);
  }
  float ridge = x + 0.023 * cos(uv.y * 6.28) + 0.008 + 0.008 * sin(uv.y * 14.0);
  float glint = smoothstep(-1.25, 1.25, speed);
  float gleam = 0.19 * bell(ridge * 63.0) + 0.095 * bell(ridge * 34.0);
  gleam += mix(0.23, 0.035, glint) * bell((ridge + 0.083) * 90.0);
  gleam += mix(0.052, 0.223, glint) * bell((ridge - 0.134) * 92.0);
  gleam += 0.075 * bell((ridge - 0.207) * 52.0) + 0.061 * bell((ridge + 0.174) * 44.0);
  if (glassMode) {
    float gAdd = clamp(amount * effects.z * (gleam * 0.9 + 0.08 * band), 0.0, 1.0);
    vec3 outRgb = clamp(result.rgb + vec3(gAdd * 0.92), 0.0, 1.0);
    float outA = clamp(result.a + gAdd * 0.65, 0.0, 1.0);
    fragColor = vec4(outRgb, outA);
  } else {
    vec3 color = result.rgb + amount * effects.z * (gleam * (1.0 - result.rgb * 0.62) + 0.13 * band * (0.53 - result.rgb));
    fragColor = vec4(color, 1.0);
  }
}`;

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function wrapLines(ctx, text, maxWidth, maxLines = 10) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function parseRgb(color, fallback = [23, 25, 35]) {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return fallback;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
}

function rgba(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function makeProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment]
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  return program;
}

function createRenderer(canvas, items, refresh) {
  const context = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!context) return null;
  const gl = context;
  const program = makeProgram(gl);
  if (!program) return null;
  const uniforms = {};
  for (const key of [
    'aspect',
    'progress',
    'velocity',
    'pointerY',
    'bgA',
    'bgB',
    'layoutA',
    'layoutB',
    'sizes',
    'rotateImages',
    'splitLayout',
    'glassMode',
    'effects'
  ]) {
    uniforms[key] = gl.getUniformLocation(program, key);
  }
  ['titleA', 'imageA', 'titleB', 'imageB'].forEach((name, i) => gl.uniform1i(gl.getUniformLocation(program, name), i));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const buffer = document.createElement('canvas');
  const ctx = buffer.getContext('2d');
  const swatch = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  swatch.canvas.width = swatch.canvas.height = 1;
  const cache = new Map();
  let lastFont = '';
  let lastSplitKey = '';

  function upload(texture) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buffer);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  function paintEmpty(texture) {
    buffer.width = 4;
    buffer.height = 4;
    ctx.clearRect(0, 0, 4, 4);
    upload(texture);
  }

  function paintSplitCard(index, entry, fontFamily, fontWeight) {
    const item = items[index];
    const cw = Math.max(1, canvas.width);
    const ch = Math.max(1, canvas.height);
    const ratio = cw / ch;
    const W = Math.round(clamp(cw, 960, 1920));
    const H = Math.max(360, Math.round(W / ratio));

    buffer.width = W;
    buffer.height = H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const bgRgb = parseRgb(item.background || '#d4d7e5');
    const inkRgb = parseRgb(item.color || '#171923');
    entry.bg = bgRgb.map(v => v / 255);
    entry.metrics = [1, W / H, 1];

    const isStacked = ratio < 1.25;
    const padX = Math.round(W * (isStacked ? 0.145 : 0.085));
    const padY = Math.round(H * (isStacked ? 0.08 : 0.13));

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const label = item.label || `PROJECT ${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    const techList = Array.isArray(item.tools) ? item.tools : [];
    const description = item.description || '';

    if (isStacked) {
      // Mobile / portrait stacked single-card layout (vertically balanced above repo button)
      const contentW = W - padX * 2;
      const labelSize = Math.round(clamp(W * 0.025, 18, 24));
      let titleSizePx = Math.round(clamp(W * 0.062, 34, 58));
      const bodySize = Math.round(clamp(W * 0.032, 22, 30));
      const pillFont = Math.round(clamp(W * 0.025, 17, 23));

      ctx.font = `${Math.max(600, fontWeight)} ${titleSizePx}px ${fontFamily}`;
      let titleLines = wrapLines(ctx, item.title, contentW, 3);
      while (titleLines.length > 2 && titleSizePx > 42) {
        titleSizePx = Math.round(titleSizePx * 0.92);
        ctx.font = `${Math.max(600, fontWeight)} ${titleSizePx}px ${fontFamily}`;
        titleLines = wrapLines(ctx, item.title, contentW, 3);
      }

      ctx.font = `400 ${bodySize}px ${fontFamily}`;
      const descLines = wrapLines(ctx, description, contentW, 7);

      // Measure pill rows so we can vertically center the entire content block
      ctx.font = `600 ${pillFont}px ${fontFamily}`;
      const pillH = Math.round(pillFont * 2.1);
      const gapX = Math.round(pillFont * 0.52);
      const gapY = Math.round(pillFont * 0.5);
      const maxUsableBottom = Math.round(H * 0.79);
      const pillRows = [];
      let row = [];
      let rowX = 0;
      for (const tool of techList) {
        const tw = ctx.measureText(tool).width;
        const pw = Math.round(tw + pillFont * 1.45);
        if (row.length > 0 && rowX + pw > contentW) {
          pillRows.push(row);
          row = [];
          rowX = 0;
        }
        row.push({ tool, pw });
        rowX += pw + gapX;
      }
      if (row.length > 0) pillRows.push(row);

      const labelBlockH = labelSize * 1.85;
      const titleBlockH = titleLines.length * titleSizePx * 1.12;
      const dividerGapTop = H * 0.022;
      const dividerGapBottom = H * 0.032;
      const descBlockH = descLines.length * bodySize * 1.42;
      const pillsGapTop = H * 0.03;
      const fullPillsH = pillRows.length ? pillRows.length * pillH + (pillRows.length - 1) * gapY : 0;
      const availableH = Math.max(0, maxUsableBottom - padY);
      const rawBlockH = labelBlockH + titleBlockH + dividerGapTop + 3 + dividerGapBottom + descBlockH + pillsGapTop + fullPillsH;
      const startY = rawBlockH < availableH ? padY + Math.round((availableH - rawBlockH) * 0.44) : padY;

      let y = startY;
      ctx.font = `700 ${labelSize}px ${fontFamily}`;
      ctx.fillStyle = rgba(inkRgb, 0.58);
      ctx.fillText(label, padX, y);
      y += labelBlockH;

      ctx.font = `${Math.max(600, fontWeight)} ${titleSizePx}px ${fontFamily}`;
      ctx.fillStyle = rgba(inkRgb, 0.96);
      for (const line of titleLines) {
        ctx.fillText(line, padX, y);
        y += titleSizePx * 1.12;
      }

      y += dividerGapTop;
      ctx.fillStyle = rgba(inkRgb, 0.25);
      ctx.fillRect(padX, y, Math.min(contentW * 0.2, 84), 3);
      y += 3 + dividerGapBottom;

      ctx.font = `400 ${bodySize}px ${fontFamily}`;
      ctx.fillStyle = rgba(inkRgb, 0.84);
      for (const line of descLines) {
        ctx.fillText(line, padX, y);
        y += bodySize * 1.42;
      }

      y += pillsGapTop;
      ctx.font = `600 ${pillFont}px ${fontFamily}`;
      for (const pRow of pillRows) {
        if (y + pillH > maxUsableBottom) break;
        let px = padX;
        for (const { tool, pw } of pRow) {
          drawRoundedRect(ctx, px, y, pw, pillH, pillH / 2);
          ctx.fillStyle = rgba(inkRgb, 0.11);
          ctx.fill();
          ctx.strokeStyle = rgba(inkRgb, 0.24);
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = rgba(inkRgb, 0.92);
          ctx.textBaseline = 'middle';
          ctx.fillText(tool, px + pillFont * 0.72, y + pillH / 2 + 1);
          ctx.textBaseline = 'top';
          px += pw + gapX;
        }
        y += pillH + gapY;
      }
    } else {
      // Desktop / wide split card: Left = Title, Right = Description & Technologies (Git link button sits cleanly overlaid at bottom-right)
      const splitX = Math.round(W * 0.455);
      const leftX = padX;
      const leftW = splitX - leftX - Math.round(W * 0.04);
      const rightX = splitX + Math.round(W * 0.04);
      const rightW = W - padX - rightX;

      const labelSize = Math.round(clamp(H * 0.026, 13, 20));
      const titleSizePx = Math.round(clamp(W * 0.044, 34, 72));
      const sectionLabelSize = Math.round(clamp(H * 0.024, 12, 18));
      const bodySize = Math.round(clamp(H * 0.036, 18, 30));
      const pillFont = Math.round(clamp(H * 0.026, 13, 21));

      // Subtle vertical divider between left title and right details
      ctx.fillStyle = rgba(inkRgb, 0.16);
      ctx.fillRect(splitX, padY, 2, H - padY * 2);

      // Left column: vertically centered counter + big bold project title + accent bar
      ctx.font = `${Math.max(600, fontWeight)} ${titleSizePx}px ${fontFamily}`;
      let titleLines = wrapLines(ctx, item.title, leftW, 4);
      let actualTitleSize = titleSizePx;
      while (titleLines.length > 3 && actualTitleSize > 30) {
        actualTitleSize = Math.round(actualTitleSize * 0.9);
        ctx.font = `${Math.max(600, fontWeight)} ${actualTitleSize}px ${fontFamily}`;
        titleLines = wrapLines(ctx, item.title, leftW, 4);
      }

      const leftBlockH = labelSize * 2.2 + titleLines.length * actualTitleSize * 1.12 + 28;
      let ly = Math.round((H - leftBlockH) / 2);

      ctx.font = `700 ${labelSize}px ${fontFamily}`;
      ctx.fillStyle = rgba(inkRgb, 0.56);
      ctx.fillText(label, leftX, ly);
      ly += labelSize * 2.2;

      ctx.font = `${Math.max(600, fontWeight)} ${actualTitleSize}px ${fontFamily}`;
      ctx.fillStyle = rgba(inkRgb, 0.96);
      for (const line of titleLines) {
        ctx.fillText(line, leftX, ly);
        ly += actualTitleSize * 1.12;
      }

      ly += 18;
      ctx.fillStyle = rgba(inkRgb, 0.36);
      ctx.fillRect(leftX, ly, Math.min(leftW * 0.28, 96), 4);

      // Right column: Description + Technologies
      let ry = padY + Math.round(H * 0.03);

      ctx.font = `700 ${sectionLabelSize}px ${fontFamily}`;
      ctx.fillStyle = rgba(inkRgb, 0.54);
      ctx.fillText('DESCRIPTION', rightX, ry);
      ry += sectionLabelSize * 1.85;

      ctx.font = `400 ${bodySize}px ${fontFamily}`;
      ctx.fillStyle = rgba(inkRgb, 0.86);
      const descLines = wrapLines(ctx, description, rightW, 6);
      for (const line of descLines) {
        ctx.fillText(line, rightX, ry);
        ry += bodySize * 1.42;
      }

      ry += Math.round(H * 0.055);
      ctx.font = `700 ${sectionLabelSize}px ${fontFamily}`;
      ctx.fillStyle = rgba(inkRgb, 0.54);
      ctx.fillText('TECHNOLOGIES', rightX, ry);
      ry += sectionLabelSize * 1.85;

      ctx.font = `600 ${pillFont}px ${fontFamily}`;
      let px = rightX;
      const pillH = Math.round(pillFont * 2.15);
      const gapX = Math.round(pillFont * 0.6);
      const gapY = Math.round(pillFont * 0.6);
      const maxPillY = H - padY - pillH * 1.4;

      for (const tool of techList) {
        const tw = ctx.measureText(tool).width;
        const pw = Math.round(tw + pillFont * 1.55);
        if (px + pw > rightX + rightW && px > rightX) {
          px = rightX;
          ry += pillH + gapY;
        }
        if (ry > maxPillY) break;
        drawRoundedRect(ctx, px, ry, pw, pillH, pillH / 2);
        ctx.fillStyle = rgba(inkRgb, 0.11);
        ctx.fill();
        ctx.strokeStyle = rgba(inkRgb, 0.24);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = rgba(inkRgb, 0.92);
        ctx.textBaseline = 'middle';
        ctx.fillText(tool, px + pillFont * 0.78, ry + pillH / 2 + 1);
        ctx.textBaseline = 'top';
        px += pw + gapX;
      }
    }

    upload(entry.product);
    paintEmpty(entry.title);
    entry.ready = true;
  }

  function paintTitle(index, entry) {
    const { title, color, background } = items[index];
    const mark = title.endsWith('™');
    const text = mark ? title.slice(0, -1) : title;
    buffer.width = Math.round(clamp(canvas.width * 1.5, 960, 1536));
    buffer.height = Math.round(buffer.width / 3);
    swatch.fillStyle = background || '#d4d7e5';
    swatch.fillRect(0, 0, 1, 1);
    entry.bg = Array.from(swatch.getImageData(0, 0, 1, 1).data.slice(0, 3), v => v / 255);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, buffer.width, buffer.height);
    ctx.font = lastFont;
    ctx.letterSpacing = '-8px';
    const width = ctx.measureText(text).width;
    const fullWidth = Math.max(730, width + (mark ? 132 : 48));
    const h = ctx.measureText('H').actualBoundingBoxAscent;
    const scale = buffer.width / fullWidth;
    ctx.translate(buffer.width / 2, buffer.height / 2);
    ctx.scale(scale, scale);
    ctx.fillStyle = color || '#171923';
    ctx.fillText(text, -(width + 8) / 2, h / 2);
    if (mark) {
      ctx.font = 'bold 46px Arial, sans-serif';
      ctx.letterSpacing = '0px';
      ctx.fillText('™', width / 2 + 4, -h / 2 + 32);
    }
    entry.metrics = [fullWidth / 200, buffer.width / buffer.height, items[index].imageScale ?? 1];
    upload(entry.title);
  }

  function load(index, options) {
    const isSplit = options.layout === 'split';
    const cached = cache.get(index);
    if (cached) return cached;
    const entry = {
      title: gl.createTexture(),
      product: gl.createTexture(),
      image: new Image(),
      bg: [],
      metrics: [],
      ready: false
    };
    cache.set(index, entry);

    if (isSplit) {
      paintSplitCard(index, entry, options.fontFamily, options.fontWeight);
      return entry;
    }

    paintTitle(index, entry);
    const image = entry.image;
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      const side = Math.round(clamp(canvas.width * 1.25, 768, 1280));
      buffer.width = buffer.height = side;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, side, side);
      const scale = (0.8 * side) / Math.max(image.naturalWidth, image.naturalHeight * 1.5);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = side * 0.045;
      ctx.shadowOffsetY = side * 0.024;
      ctx.drawImage(image, (side - w) / 2, (side - h) / 2, w, h);
      ctx.shadowBlur = side * 0.012;
      ctx.shadowOffsetY = side * 0.013;
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.drawImage(image, (side - w) / 2, (side - h) / 2, w, h);
      upload(entry.product);
      entry.ready = true;
      refresh();
    };
    image.src = items[index].image;
    return entry;
  }

  function remove(entry, index) {
    entry.image.onload = null;
    gl.deleteTexture(entry.title);
    gl.deleteTexture(entry.product);
    cache.delete(index);
  }

  function bind(entry, start) {
    gl.activeTexture(gl.TEXTURE0 + start);
    gl.bindTexture(gl.TEXTURE_2D, entry.title);
    gl.activeTexture(gl.TEXTURE0 + start + 1);
    gl.bindTexture(gl.TEXTURE_2D, entry.product);
  }

  return {
    resetFont() {
      lastFont = '';
      lastSplitKey = '';
    },
    draw(position, speed, y, options, at) {
      const { distortion, dispersion, shine, titleSize, imageSize, fontFamily, fontWeight, layout } = options;
      const isSplit = layout === 'split';

      if (isSplit) {
        const splitKey = `${canvas.width}x${canvas.height}:${fontWeight}:${fontFamily}`;
        if (lastSplitKey !== splitKey) {
          lastSplitKey = splitKey;
          cache.forEach((entry, index) => paintSplitCard(index, entry, fontFamily, fontWeight));
        }
      } else {
        const font = `${fontWeight} 200px ${fontFamily}`;
        if (lastFont !== font) {
          lastFont = font;
          cache.forEach((entry, index) => paintTitle(index, entry));
        }
      }

      const base = Math.floor(position);
      const progress = position - base;
      const current = at(base);
      const next = at(base + 1);
      const prev = at(base - 1);
      const a = load(current, options);
      const b = progress ? load(next, options) : a;

      if (!progress) {
        if (a.ready) {
          load(next, options);
          load(prev, options);
        }
        cache.forEach((entry, index) => {
          if (index !== current && index !== next && index !== prev) remove(entry, index);
        });
      }

      if (!a.ready || !b.ready) return false;
      bind(a, 0);
      bind(b, 2);
      gl.uniform3fv(uniforms.bgA, a.bg);
      gl.uniform3fv(uniforms.bgB, b.bg);
      gl.uniform3fv(uniforms.layoutA, a.metrics);
      gl.uniform3fv(uniforms.layoutB, b.metrics);
      gl.uniform2f(uniforms.sizes, titleSize, imageSize);
      gl.uniform1i(uniforms.rotateImages, options.rotateImages ? 1 : 0);
      gl.uniform1i(uniforms.splitLayout, isSplit ? 1 : 0);
      gl.uniform1i(uniforms.glassMode, options.glass ? 1 : 0);
      gl.uniform3f(uniforms.effects, distortion, dispersion, shine);
      gl.uniform1f(uniforms.aspect, canvas.width / canvas.height);
      gl.uniform1f(uniforms.progress, progress);
      gl.uniform1f(uniforms.velocity, speed);
      gl.uniform1f(uniforms.pointerY, y);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose() {
      cache.forEach(remove);
      gl.deleteProgram(program);
    }
  };
}

export default function LiquidDrag({
  items = DEFAULT_ITEMS,
  layout = 'stacked',
  glass = false,
  initialIndex = 0,
  draggable = true,
  rotateImages = false,
  keyboard = true,
  showArrows = true,
  showDots = false,
  loop = true,
  duration = 0.85,
  dragSensitivity = 1,
  distortion = 1,
  dispersion = 1,
  shine = 1,
  titleSize = 1,
  imageSize = 1,
  fontFamily = 'Helvetica Neue, Arial, sans-serif',
  fontWeight = 500,
  maxDpr = 2,
  onIndexChange,
  className = '',
  style,
  ariaLabel = 'Product carousel'
}) {
  const root = useRef(null);
  const surface = useRef(null);
  const controls = useRef(null);
  const options = {
    layout,
    glass,
    draggable,
    rotateImages,
    loop,
    duration,
    dragSensitivity,
    distortion,
    dispersion,
    shine,
    titleSize,
    imageSize,
    fontFamily,
    fontWeight,
    maxDpr,
    onIndexChange
  };
  const latest = useRef(options);
  const count = items.length;
  const start = clamp(Math.round(initialIndex), 0, Math.max(0, count - 1));
  const [index, setIndex] = useState(start);
  const [fallback, setFallback] = useState(true);
  const [isMoving, setIsMoving] = useState(false);
  const playlist = JSON.stringify(items);

  useEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    controls.current?.refresh();
  }, [layout, glass, loop, titleSize, imageSize, rotateImages, distortion, dispersion, shine, fontFamily, fontWeight, maxDpr]);

  useEffect(() => {
    if (!count) return;
    const host = root.current;
    const canvas = surface.current;
    const slides = JSON.parse(playlist);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const at = n => (latest.current.loop ? ((n % count) + count) % count : clamp(n, 0, count - 1));
    let frame = 0;
    let last = 0;
    let selected = start;
    let position = start;
    let target = start;
    let velocity = 0;
    let pointerY = 0.5;
    let drag = null;
    let tween = null;
    let movingState = false;

    function syncMoving(nextMoving) {
      if (movingState !== nextMoving) {
        movingState = nextMoving;
        setIsMoving(nextMoving);
      }
    }

    function refresh() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    let renderer = createRenderer(canvas, slides, refresh);
    setIndex(start);

    function tick(now) {
      frame = 0;
      const dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      const opts = latest.current;
      const before = position;
      if (drag && renderer && !motion.matches) {
        const offset = position - target;
        const decay = Math.exp(-20 * dt);
        const travel = (velocity + 20 * offset) * dt;
        position = target + (offset + travel) * decay;
        velocity = (velocity - 20 * travel) * decay;
        if (Math.abs(target - position) < 0.0001 && Math.abs(velocity) < 0.001) {
          position = target;
          velocity = 0;
        }
      } else if (tween) {
        const t =
          !renderer || motion.matches || tween.length <= 0 ? 1 : clamp((now - tween.start) / tween.length, 0, 1);
        let ease = t * t * (3 - 2 * t);
        if (tween.momentum !== null) {
          const slope = 1 - tween.momentum;
          ease = (1 - (1 + 7 * t * slope) * Math.exp(-7 * t)) / (1 - (1 + 7 * slope) * Math.exp(-7));
        }
        position = tween.from + (tween.to - tween.from) * ease;
        velocity += ((position - before) / dt - velocity) * (1 - Math.exp(-dt / 0.035));
        if (t === 1) {
          selected = position = target = at(tween.to);
          tween = null;
          velocity = 0;
        }
      }

      syncMoving(Boolean(drag || tween));

      const width = host.clientWidth;
      const height = host.clientHeight;
      if (width && height && renderer) {
        const dpr = Math.min(
          window.devicePixelRatio || 1,
          Math.max(0.5, opts.maxDpr),
          Math.sqrt(2400000 / (width * height))
        );
        const w = Math.round(width * dpr);
        const h = Math.round(height * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ready = renderer.draw(position, velocity, pointerY, opts, at);
        if (!tween && !drag) setFallback(!ready);
      } else if (!renderer) setFallback(true);
      if (tween || (drag && renderer && !motion.matches && (position !== target || Math.abs(velocity) > 0.001)))
        refresh();
    }

    function animate(to, release) {
      const opts = latest.current;
      const lead = target - position;
      target = opts.loop ? to : at(to);
      const next = at(target);
      const distance = Math.min(1, Math.abs(target - position));
      const length = Math.max(0, opts.duration) * (release ? 800 : 1000 * Math.sqrt(distance));
      tween = {
        from: position,
        to: target,
        start: performance.now(),
        length: position === target ? 0 : length,
        momentum: release && distance > 0 ? clamp((1.38 * lead) / (target - position), 0, 1) : null
      };
      if (next !== selected) {
        selected = next;
        setIndex(next);
        opts.onIndexChange?.(next);
      }
      refresh();
    }

    function go(step) {
      if (count < 2 || drag) return;
      pointerY = 0.5;
      const next = (tween?.to ?? selected) + step;
      if (Math.abs(next - position) > 2 || (!latest.current.loop && at(next) !== next)) return;
      animate(next, false);
    }

    function down(e) {
      if (!e.isPrimary || e.button !== 0 || !latest.current.draggable || count < 2 || e.target.closest('button, a'))
        return;
      const bounds = host.getBoundingClientRect();
      host.setPointerCapture(e.pointerId);
      host.style.cursor = 'grabbing';
      host.focus({ preventScroll: true });
      drag = { id: e.pointerId, x: e.clientX, origin: position, time: e.timeStamp, speed: 0, bounds };
      tween = null;
      velocity = 0;
      target = position;
      pointerY = clamp((e.clientY - bounds.top) / bounds.height, 0, 1);
      syncMoving(true);
    }

    function move(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const { bounds, origin, x } = drag;
      const delta = ((x - e.clientX) * latest.current.dragSensitivity) / bounds.width;
      const value = clamp(origin + delta, Math.ceil(origin) - 1, Math.floor(origin) + 1);
      const next = latest.current.loop ? value : at(value);
      const speed = ((next - target) * 1000) / Math.max(8, e.timeStamp - drag.time);
      drag.speed = 0.4 * drag.speed + 0.6 * speed;
      drag.time = e.timeStamp;
      pointerY = clamp((e.clientY - bounds.top) / bounds.height, 0, 1);
      target = next;
      refresh();
    }

    function up(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const { origin, speed, time } = drag;
      const delta = target - origin;
      const flick = e.timeStamp - time < 100 && Math.abs(speed) > 0.55 && Math.abs(delta) > 0.025;
      const advance = e.type === 'pointerup' && (Math.abs(delta) > 0.15 || flick);
      const to = advance ? (delta > 0 ? Math.floor(origin) + 1 : Math.ceil(origin) - 1) : Math.round(origin);
      drag = null;
      host.style.cursor = latest.current.draggable ? 'grab' : '';
      animate(to, true);
    }

    function lost(event) {
      event.preventDefault();
      renderer?.dispose();
      renderer = null;
      setFallback(true);
    }

    function restored() {
      renderer = createRenderer(canvas, slides, refresh);
      refresh();
    }

    function fontsReady() {
      renderer?.resetFont();
      refresh();
    }

    controls.current = { go, refresh };
    const observer = new ResizeObserver(refresh);
    observer.observe(host);
    document.fonts?.addEventListener('loadingdone', fontsReady);
    host.addEventListener('pointerdown', down);
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerup', up);
    host.addEventListener('pointercancel', up);
    host.addEventListener('lostpointercapture', up);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    refresh();
    return () => {
      controls.current = null;
      if (drag) host.style.cursor = latest.current.draggable ? 'grab' : '';
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', fontsReady);
      host.removeEventListener('pointerdown', down);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerup', up);
      host.removeEventListener('pointercancel', up);
      host.removeEventListener('lostpointercapture', up);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      cancelAnimationFrame(frame);
      renderer?.dispose();
    };
  }, [playlist, count, start]);

  if (!count) return null;
  const item = items[index] ?? items[start];
  const canDrag = draggable && count > 1;
  const isSplit = layout === 'split';
  const ink = item.color || '#171923';
  const bg = item.background || '#d4d7e5';

  return (
    <div
      ref={root}
      className={`liquid-drag ${isSplit ? 'liquid-drag--split' : ''} ${glass ? 'liquid-drag--glass apple-glass' : ''} ${className}`}
      role="region"
      aria-label={ariaLabel}
      aria-roledescription="carousel"
      tabIndex={keyboard && count > 1 ? 0 : undefined}
      onKeyDown={e => {
        if (!keyboard || count < 2 || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          controls.current?.go(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      style={{
        touchAction: canDrag ? 'pan-y pinch-zoom' : 'auto',
        cursor: canDrag ? 'grab' : undefined,
        ...(glass ? {} : { background: bg }),
        ...style
      }}
    >
      <canvas
        ref={surface}
        aria-hidden="true"
        className="liquid-drag__canvas"
        style={{ visibility: fallback ? 'hidden' : 'visible' }}
      />
      {fallback && !isSplit && (
        <div className="liquid-drag__fallback" aria-hidden="true">
          <span
            style={{
              fontFamily,
              fontWeight,
              color: ink,
              fontSize: `min(${titleSize * 13.6}cqw, ${titleSize * 26}cqh)`
            }}
          >
            {item.title}
          </span>
          <img
            alt=""
            src={item.image}
            draggable={false}
            style={{ transform: `translate(-50%, -50%) scale(${imageSize * (item.imageScale ?? 1)})` }}
          />
        </div>
      )}
      {fallback && isSplit && (
        <div className="liquid-drag__split-fallback" style={{ color: ink }}>
          <div className="liquid-drag__split-left">
            <span className="liquid-drag__split-label">
              {item.label || `PROJECT ${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`}
            </span>
            <h3 style={{ fontFamily, fontWeight }}>{item.title}</h3>
          </div>
          <div className="liquid-drag__split-right">
            <span className="liquid-drag__split-label">DESCRIPTION</span>
            <p>{item.description}</p>
            {Array.isArray(item.tools) && item.tools.length > 0 && (
              <>
                <span className="liquid-drag__split-label">TECHNOLOGIES</span>
                <div className="liquid-drag__split-tools">
                  {item.tools.map(tool => (
                    <span key={tool}>{tool}</span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {isSplit && item.repoUrl && (
        <a
          href={item.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`liquid-drag__repo ${glass ? 'liquid-drag__repo--glass' : ''} ${isMoving ? 'is-moving' : ''}`}
          style={
            glass
              ? undefined
              : {
                  background: ink,
                  color: bg
                }
          }
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
          <span>{item.repoLabel || 'View GitHub'}</span>
        </a>
      )}
      {showDots && count > 1 && (
        <div className="liquid-drag__dots" aria-hidden="true">
          {items.map((_, idx) => (
            <span
              key={idx}
              className={`liquid-drag__dot ${idx === index ? 'is-active' : ''}`}
              style={{ background: ink }}
            />
          ))}
        </div>
      )}
      <span className="liquid-drag__status" aria-live="polite" aria-atomic="true">
        {index + 1} of {count}. {item.title} {item.alt}
      </span>
      {showArrows &&
        count > 1 &&
        [-1, 1].map(step => (
          <button
            key={step}
            type="button"
            className={`liquid-drag__arrow liquid-drag__${step < 0 ? 'prev' : 'next'}`}
            aria-label={step < 0 ? 'Previous slide' : 'Next slide'}
            disabled={!loop && (index + step < 0 || index + step >= count)}
            onClick={() => controls.current?.go(step)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              style={{ transform: step < 0 ? 'rotate(180deg)' : undefined }}
            >
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </button>
        ))}
    </div>
  );
}
