/**
 * JPEG metadata walker (TS-4, NFR6.3, security-design contract 7).
 *
 * Walks the segments from SOI up to the first SOS and returns one line per
 * refused segment (any APP1, APP13, COM) and per structural problem (not a
 * JPEG, truncated, overlong segment, end of file before SOS). An empty list
 * means the file is clean. Pure; the caller decides what to do.
 *
 * Known limit: data after EOI and metadata inside scan data are not inspected.
 */

const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;
const APP1 = 0xe1;
const APP13 = 0xed;
const COM = 0xfe;

const APP1_KINDS: readonly (readonly [string, string])[] = [
  ['Exif\0\0', 'EXIF'],
  ['http://ns.adobe.com/xap/1.0/\0', 'XMP'],
  ['http://ns.adobe.com/xmp/extension/\0', 'XMP extension'],
];

function hex(marker: number): string {
  return `FF${marker.toString(16).toUpperCase().padStart(2, '0')}`;
}

function startsWithAscii(bytes: Uint8Array, offset: number, end: number, text: string): boolean {
  if (offset + text.length > end) {
    return false;
  }
  for (let index = 0; index < text.length; index += 1) {
    if (bytes[offset + index] !== text.charCodeAt(index)) {
      return false;
    }
  }
  return true;
}

function app1Kind(bytes: Uint8Array, payloadStart: number, payloadEnd: number): string {
  for (const [signature, kind] of APP1_KINDS) {
    if (startsWithAscii(bytes, payloadStart, payloadEnd, signature)) {
      return kind;
    }
  }
  return 'other';
}

function isStandalone(marker: number): boolean {
  return marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7);
}

/** The WebP chunks that hold only the picture. Anything else (EXIF, XMP, ICCP) is refused. */
const WEBP_PICTURE_CHUNKS = new Set(['VP8X', 'VP8 ', 'VP8L', 'ALPH']);

function webpMetadata(bytes: Uint8Array): string[] {
  const found: string[] = [];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 12;
  while (pos < bytes.length) {
    if (pos + 8 > bytes.length) {
      found.push(`truncated: WebP chunk at byte ${pos} has no length`);
      return found;
    }
    const name = String.fromCharCode(...bytes.subarray(pos, pos + 4));
    const length = view.getUint32(pos + 4, true);
    if (pos + 8 + length > bytes.length) {
      found.push(
        `overlong WebP chunk at byte ${pos}: ${length} bytes run past the end of the file`,
      );
      return found;
    }
    if (!WEBP_PICTURE_CHUNKS.has(name)) {
      found.push(`WebP ${name.trim()} chunk at byte ${pos}`);
    }
    pos += 8 + length + (length % 2);
  }
  return found;
}

export function findPhotoMetadata(bytes: Uint8Array): string[] {
  if (
    startsWithAscii(bytes, 0, bytes.length, 'RIFF') &&
    startsWithAscii(bytes, 8, bytes.length, 'WEBP')
  ) {
    return webpMetadata(bytes);
  }
  if (bytes[0] !== 0xff || bytes[1] !== SOI) {
    return ['not a JPEG: the file does not start with the SOI marker FFD8'];
  }

  const found: string[] = [];
  let pos = 2;
  for (;;) {
    const lead = bytes[pos];
    if (lead === undefined) {
      found.push('end of file before SOS');
      return found;
    }
    if (lead !== 0xff) {
      found.push(`not a JPEG: expected a marker at byte ${pos}`);
      return found;
    }
    // Fill bytes: any run of FF before the marker byte.
    while (bytes[pos] === 0xff) {
      pos += 1;
    }
    const marker = bytes[pos];
    if (marker === undefined) {
      found.push('end of file before SOS');
      return found;
    }
    const markerAt = pos - 1;
    pos += 1;
    if (isStandalone(marker)) {
      continue;
    }
    if (marker === EOI || marker === SOI || marker === 0x00) {
      found.push(`not a JPEG: unexpected marker ${hex(marker)} at byte ${markerAt} before SOS`);
      return found;
    }

    const high = bytes[pos];
    const low = bytes[pos + 1];
    if (high === undefined || low === undefined) {
      found.push(`truncated: segment ${hex(marker)} at byte ${markerAt} has no length`);
      return found;
    }
    const length = (high << 8) | low;
    const segmentEnd = pos + length;
    if (length < 2) {
      found.push(`bad segment: ${hex(marker)} at byte ${markerAt} declares ${length} bytes`);
      return found;
    }
    if (segmentEnd > bytes.length) {
      found.push(
        `overlong segment: ${hex(marker)} at byte ${markerAt} declares ${length} bytes, past the end of the file`,
      );
      return found;
    }

    const payloadStart = pos + 2;
    if (marker === APP1) {
      found.push(`APP1 ${app1Kind(bytes, payloadStart, segmentEnd)} segment at byte ${markerAt}`);
    } else if (marker === APP13) {
      found.push(`APP13 (IPTC/Photoshop) segment at byte ${markerAt}`);
    } else if (marker === COM) {
      found.push(`COM comment segment at byte ${markerAt}`);
    } else if (marker === SOS) {
      return found;
    }
    pos = segmentEnd;
  }
}
