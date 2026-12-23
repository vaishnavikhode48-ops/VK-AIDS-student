import { Item } from '../types';
import { MAX_IMAGE_BASE64_LENGTH, MAX_IMAGE_DIMENSION } from './constants';

/**
 * Normalizes a BT ID by stripping spaces and uppercasing.
 * Accepts 24BT, 25BT, or 26BT followed by 3 or 4 digits (not all zeros).
 * Pads 3-digit numbers with a leading zero so they match the 4-digit backend check.
 */
export function normalizeBtId(raw: string): string {
  const cleaned = raw.replace(/\s+/g, '').toUpperCase();
  if (cleaned === 'ADMIN') return 'ADMIN';
  const match = cleaned.match(/^(24|25|26)BT(\d{3,4})$/);
  if (!match) return cleaned;
  const [, prefix, digits] = match;
  return `${prefix}BT${digits.padStart(4, '0')}`;
}

export function isValidBtId(raw: string): boolean {
  const cleaned = raw.replace(/\s+/g, '').toUpperCase();
  const match = cleaned.match(/^(24|25|26)BT(\d{3,4})$/);
  if (!match) return false;
  const numeric = Number(match[2]);
  return Number.isInteger(numeric) && numeric > 0;
}

export function isSafeHttpUrl(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function buildMailtoHref(email: string, subject: string): string {
  const cleanEmail = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return '';
  return `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(subject)}`;
}

export function formatTimeAgo(isoDate: string): string {
  const time = new Date(isoDate).getTime();
  if (Number.isNaN(time)) return '';
  const diffSec = Math.floor((Date.now() - time) / 1000);
  if (diffSec < 0) return 'Just now';
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(time).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return 'Not specified';
  const normalized = dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildItemShareUrl(id: string): string {
  return `${window.location.origin}${window.location.pathname}#item-${encodeURIComponent(id)}`;
}

export function parseHashRoute(): { isAdmin: boolean; itemId: string | null } {
  const raw = window.location.hash || '';
  if (raw === '#admin' || raw.startsWith('#admin?')) {
    return { isAdmin: true, itemId: null };
  }
  if (raw.startsWith('#item-')) {
    const id = decodeURIComponent(raw.slice(6)).trim();
    return { isAdmin: false, itemId: id || null };
  }
  return { isAdmin: false, itemId: null };
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy copy
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'in', 'on', 'at', 'of', 'to', 'for', 'with', 'near',
  'by', 'my', 'and', 'or', 'is', 'was', 'it', 'from', 'lost', 'found', 'item',
]);

function extractWords(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
  );
}

/**
 * Possible matches: opposite type, same category, status open.
 * Same location = +2, each shared title word = +1. Top 3 above 0.
 */
export function findPossibleMatches(target: Item, allItems: Item[]): Array<{ item: Item; score: number }> {
  const targetWords = extractWords(target.title);
  const scored: Array<{ item: Item; score: number }> = [];

  for (const candidate of allItems) {
    if (candidate.id === target.id) continue;
    if (candidate.status !== 'open') continue;
    if (candidate.type === target.type) continue;
    if (candidate.category.toLowerCase() !== target.category.toLowerCase()) continue;

    let score = 0;
    if (
      target.location &&
      candidate.location &&
      candidate.location.toLowerCase() === target.location.toLowerCase()
    ) {
      score += 2;
    }

    const candidateWords = extractWords(candidate.title);
    for (const word of targetWords) {
      if (candidateWords.has(word)) {
        score += 1;
      }
    }

    if (score > 0) {
      scored.push({ item: candidate, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime())
    .slice(0, 3);
}

/**
 * Resizes an image File to max 800px on its longest side and outputs a JPEG base64 string
 * WITHOUT the `data:image/jpeg;base64,` prefix, ready for Apps Script DriveApp upload.
 */
export async function resizeImageToJpegBase64(file: File): Promise<{
  base64: string;
  previewUrl: string;
  sizeBytes: number;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image.'));
    el.src = dataUrl;
  });

  let { width, height } = img;
  const maxSide = Math.max(width, height);
  if (maxSide > MAX_IMAGE_DIMENSION) {
    const scale = MAX_IMAGE_DIMENSION / maxSide;
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image compression is not supported in this browser.');
  }

  // Paint white background so transparent PNGs become clean JPEGs
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.82;
  let outputUrl = canvas.toDataURL('image/jpeg', quality);
  let base64 = outputUrl.split(',')[1] || '';

  while (base64.length > MAX_IMAGE_BASE64_LENGTH && quality > 0.45) {
    quality -= 0.12;
    outputUrl = canvas.toDataURL('image/jpeg', quality);
    base64 = outputUrl.split(',')[1] || '';
  }

  if (!base64 || base64.length > MAX_IMAGE_BASE64_LENGTH) {
    throw new Error('Compressed photo is still too large. Please try a smaller image.');
  }

  return {
    base64,
    previewUrl: outputUrl,
    sizeBytes: Math.round((base64.length * 3) / 4),
  };
}

/**
 * Neutralizes CSV formula injection by prefixing values starting with = + - @ \t \r with an apostrophe.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function exportItemsToCsv(items: Item[]): void {
  const headers = [
    'ID',
    'Type',
    'Status',
    'Title',
    'Category',
    'Location',
    'Date',
    'Description',
    'Holding',
    'Place',
    'Department',
    'Poster Name',
    'Poster Email',
    'Poster Phone',
    'Student ID',
    'Flags',
    'Likes',
    'Comments Count',
    'Photo URL',
    'Created At',
  ];

  const rows = items.map((item) => [
    item.id,
    item.type,
    item.status,
    item.title,
    item.category,
    item.location,
    item.date,
    item.description,
    item.holding,
    item.place,
    item.department,
    item.name,
    item.email,
    item.phone,
    item.studentId ?? '',
    item.flags ?? 0,
    item.likes,
    item.comments.length,
    item.photo,
    item.createdAt,
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `campus-lost-and-found-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
