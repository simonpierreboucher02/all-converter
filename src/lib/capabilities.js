import { categoryOf } from '../convert/helpers.js';

// Output formats offered per category (what the UI shows as targets).
const OUTPUTS = {
  image: ['png', 'jpg', 'webp', 'gif', 'tiff', 'bmp', 'avif', 'ico', 'pdf'],
  video: ['mp4', 'webm', 'mkv', 'mov', 'gif', 'mp3', 'wav', 'aac'],
  audio: ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'opus'],
  pdf: ['txt', 'docx', 'html', 'md', 'png', 'jpg', 'odt', 'rtf'],
  document: ['pdf', 'docx', 'odt', 'txt', 'html', 'md', 'rtf', 'epub'],
  data: ['json', 'csv', 'tsv', 'yaml', 'xml', 'sql', 'xlsx', 'pdf'],
  presentation: ['pdf', 'png', 'jpg', 'html'],
  ebook: ['epub', 'pdf', 'txt', 'html', 'docx', 'mobi', 'azw3'],
  archive: ['extract', 'zip', 'list'],
};

// PDF-specific operations (beyond simple format conversion).
export const PDF_OPERATIONS = [
  { op: 'merge', label: 'Merge PDFs', multi: true },
  { op: 'split', label: 'Split PDF' },
  { op: 'compress', label: 'Compress PDF' },
  { op: 'rotate', label: 'Rotate pages' },
  { op: 'ocr', label: 'OCR (scanned PDF → text)' },
  { op: 'extract-text', label: 'Extract text' },
];

export function suggestionsFor(ext) {
  const category = categoryOf(ext);
  if (!category) return { category: null, outputs: [], operations: [] };
  const outputs = (OUTPUTS[category] || []).filter((o) => o !== ext);
  return {
    category,
    outputs,
    operations: category === 'pdf' ? PDF_OPERATIONS : [],
  };
}

export { OUTPUTS };
