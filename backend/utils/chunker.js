const DEFAULT_MAX_CHARS = 2200;
const DEFAULT_OVERLAP_CHARS = 300;

const normalize = (value) =>
  String(value || "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

// Split a long paragraph into sentence-sized pieces, hard-splitting any single
// sentence that is itself longer than maxChars.
const splitLongSegment = (segment, maxChars) => {
  const sentences = segment.split(/(?<=[.!?])\s+/);
  const parts = [];
  let current = "";

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current.trim()) {
        parts.push(current.trim());
        current = "";
      }

      for (let i = 0; i < sentence.length; i += maxChars) {
        const piece = sentence.slice(i, i + maxChars).trim();
        if (piece) parts.push(piece);
      }
      continue;
    }

    if (!current) {
      current = sentence;
    } else if (`${current} ${sentence}`.length <= maxChars) {
      current = `${current} ${sentence}`;
    } else {
      parts.push(current.trim());
      current = sentence;
    }
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
};

const splitIntoSegments = (text, maxChars) => {
  const paragraphs = normalize(text)
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

  const segments = [];

  for (const paragraph of paragraphs) {
    if (paragraph.length <= maxChars) {
      segments.push(paragraph);
    } else {
      segments.push(...splitLongSegment(paragraph, maxChars));
    }
  }

  return segments;
};

const tailOverlap = (text, overlapChars) => {
  if (overlapChars <= 0) return "";

  let tail = text.slice(-overlapChars);
  const firstSpace = tail.indexOf(" ");

  if (firstSpace > 0 && firstSpace < tail.length - 1) {
    tail = tail.slice(firstSpace + 1);
  }

  return tail.trim();
};

// Splits text into chunks of at most maxChars characters, preferring
// paragraph/sentence boundaries and carrying a small overlap between chunks.
const chunkText = (
  text,
  { maxChars = DEFAULT_MAX_CHARS, overlapChars = DEFAULT_OVERLAP_CHARS } = {}
) => {
  const segments = splitIntoSegments(text, maxChars);
  const chunks = [];
  let current = "";

  const flush = () => {
    const trimmed = current.trim();
    if (trimmed) chunks.push(trimmed);
  };

  for (const segment of segments) {
    if (!current) {
      current = segment;
      continue;
    }

    if (`${current}\n\n${segment}`.length <= maxChars) {
      current = `${current}\n\n${segment}`;
      continue;
    }

    flush();

    const overlap = tailOverlap(
      current,
      Math.min(overlapChars, Math.floor(maxChars / 3))
    );

    current =
      overlap && `${overlap}\n\n${segment}`.length <= maxChars
        ? `${overlap}\n\n${segment}`
        : segment;
  }

  flush();
  return chunks;
};

module.exports = { chunkText, DEFAULT_MAX_CHARS, DEFAULT_OVERLAP_CHARS };
