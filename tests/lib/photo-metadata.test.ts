import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadBrandData } from '../../src/lib/brand/load.ts';
import { findPhotoMetadata } from '../../src/lib/brand/photo-metadata.ts';

// Fixtures are built here from byte arrays, so no file with real metadata is committed.

function ascii(text: string): number[] {
  return [...text].map((char) => char.charCodeAt(0));
}

/** One marker segment: FF, marker, two-byte length (payload + 2), payload. */
function segment(marker: number, payload: number[]): number[] {
  const length = payload.length + 2;
  return [0xff, marker, length >> 8, length & 0xff, ...payload];
}

const SOI = [0xff, 0xd8];
const EOI = [0xff, 0xd9];
const APP0 = segment(0xe0, [...ascii('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
const DQT = segment(0xdb, [0, ...Array.from({ length: 64 }, () => 1)]);
// SOF2: progressive DCT, 8-bit, 1 x 1 pixels, one component.
const SOF2 = segment(0xc2, [8, 0, 1, 0, 1, 1, 1, 0x11, 0]);
const DHT = segment(0xc4, [
  0,
  ...Array.from({ length: 16 }, (_, index) => (index === 0 ? 1 : 0)),
  0,
]);
const SOS = segment(0xda, [1, 1, 0, 0, 0, 0]);
const SCAN = [0x12, 0x34, 0xff, 0x00, 0x56];

function jpeg(...headerSegments: number[][]): Uint8Array {
  return Uint8Array.from([...SOI, ...headerSegments.flat(), ...SOS, ...SCAN, ...EOI]);
}

// EXIF APP1 holding a TIFF IFD with one GPSInfo (0x8825) pointer tag.
const EXIF_WITH_GPS = segment(0xe1, [
  ...ascii('Exif\0\0'),
  ...ascii('MM'),
  0x00,
  0x2a,
  0x00,
  0x00,
  0x00,
  0x08,
  0x00,
  0x01,
  0x88,
  0x25,
  0x00,
  0x04,
  0x00,
  0x00,
  0x00,
  0x01,
  0x00,
  0x00,
  0x00,
  0x1a,
  0x00,
  0x00,
  0x00,
  0x00,
]);
const XMP = segment(0xe1, [...ascii('http://ns.adobe.com/xap/1.0/\0'), ...ascii('<x:xmpmeta/>')]);
const XMP_EXTENSION = segment(0xe1, [
  ...ascii('http://ns.adobe.com/xmp/extension/\0'),
  ...ascii('0123456789ABCDEF0123456789ABCDEF'),
]);
const OTHER_APP1 = segment(0xe1, ascii('Something else'));
const APP13 = segment(0xed, [...ascii('Photoshop 3.0\0'), ...ascii('8BIM')]);
const COM = segment(0xfe, ascii('a comment'));

describe('findPhotoMetadata', () => {
  it('passes a clean progressive JPEG with SOF2 and SOS', () => {
    expect(findPhotoMetadata(jpeg(APP0, DQT, SOF2, DHT))).toEqual([]);
  });

  it('refuses EXIF, which carries the GPS IFD', () => {
    expect(findPhotoMetadata(jpeg(APP0, EXIF_WITH_GPS, SOF2))).toEqual([
      'APP1 EXIF segment at byte 20',
    ]);
  });

  it('refuses XMP, the XMP extension and any other APP1', () => {
    expect(findPhotoMetadata(jpeg(XMP, XMP_EXTENSION, OTHER_APP1, SOF2))).toEqual([
      'APP1 XMP segment at byte 2',
      `APP1 XMP extension segment at byte ${2 + XMP.length}`,
      `APP1 other segment at byte ${2 + XMP.length + XMP_EXTENSION.length}`,
    ]);
  });

  it('refuses APP13 and COM', () => {
    expect(findPhotoMetadata(jpeg(APP13, COM, SOF2))).toEqual([
      'APP13 (IPTC/Photoshop) segment at byte 2',
      `COM comment segment at byte ${2 + APP13.length}`,
    ]);
  });

  it('refuses a truncated file', () => {
    const bytes = Uint8Array.from([...SOI, ...APP0.slice(0, 3)]);
    expect(findPhotoMetadata(bytes)).toEqual(['truncated: segment FFE0 at byte 2 has no length']);
  });

  it('refuses a segment whose length runs past the end', () => {
    const bytes = Uint8Array.from([...SOI, 0xff, 0xe0, 0x01, 0x00, 1, 2, 3]);
    expect(findPhotoMetadata(bytes)).toEqual([
      'overlong segment: FFE0 at byte 2 declares 256 bytes, past the end of the file',
    ]);
  });

  it('refuses a segment length below two', () => {
    const bytes = Uint8Array.from([...SOI, 0xff, 0xe0, 0x00, 0x01, ...SOS]);
    expect(findPhotoMetadata(bytes)).toEqual(['bad segment: FFE0 at byte 2 declares 1 bytes']);
  });

  it('refuses a file that is not a JPEG', () => {
    const png = Uint8Array.from([0x89, ...ascii('PNG\r\n'), 0x1a, 0x0a]);
    expect(findPhotoMetadata(png)).toEqual([
      'not a JPEG: the file does not start with the SOI marker FFD8',
    ]);
    expect(findPhotoMetadata(new Uint8Array())).toHaveLength(1);
  });

  it('refuses a stray byte where a marker belongs, and EOI before SOS', () => {
    expect(findPhotoMetadata(Uint8Array.from([...SOI, 0x00, 0x01]))).toEqual([
      'not a JPEG: expected a marker at byte 2',
    ]);
    expect(findPhotoMetadata(Uint8Array.from([...SOI, ...APP0, ...EOI]))).toEqual([
      `not a JPEG: unexpected marker FFD9 at byte ${2 + APP0.length} before SOS`,
    ]);
  });

  it('reports end of file before SOS', () => {
    expect(findPhotoMetadata(Uint8Array.from([...SOI, ...APP0]))).toEqual([
      'end of file before SOS',
    ]);
    expect(findPhotoMetadata(Uint8Array.from([...SOI, 0xff, 0xff]))).toEqual([
      'end of file before SOS',
    ]);
  });

  it('skips fill bytes and standalone markers before a segment', () => {
    const bytes = Uint8Array.from([
      ...SOI,
      0xff,
      0xff,
      0xff,
      ...APP0,
      0xff,
      0xd0,
      0xff,
      0x01,
      0xff,
      0xff,
      ...COM,
      ...SOS,
      ...EOI,
    ]);
    const comAt = 2 + 3 + APP0.length + 4 + 2;
    expect(findPhotoMetadata(bytes)).toEqual([`COM comment segment at byte ${comAt}`]);
  });

  const chunk = (name: string, payload: number[]): number[] => [
    ...ascii(name),
    payload.length,
    0,
    0,
    0,
    ...payload,
    ...(payload.length % 2 === 1 ? [0] : []),
  ];
  const webp = (...chunks: number[][]): Uint8Array =>
    Uint8Array.from([...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBP'), ...chunks.flat()]);

  it('passes a WebP that holds only the picture, transparency included', () => {
    expect(
      findPhotoMetadata(webp(chunk('VP8X', [0, 0]), chunk('ALPH', [1, 2, 3]), chunk('VP8 ', [4]))),
    ).toEqual([]);
  });

  it('refuses EXIF, XMP and any other chunk in a WebP', () => {
    const found = findPhotoMetadata(
      webp(chunk('VP8 ', [1]), chunk('EXIF', [1, 2]), chunk('XMP ', [1, 2]), chunk('ICCP', [1, 2])),
    );
    expect(found).toEqual([
      'WebP EXIF chunk at byte 22',
      'WebP XMP chunk at byte 32',
      'WebP ICCP chunk at byte 42',
    ]);
  });

  it('refuses a cut-off or overlong WebP chunk', () => {
    expect(findPhotoMetadata(webp(ascii('VP8 ')))).toEqual([
      'truncated: WebP chunk at byte 12 has no length',
    ]);
    expect(findPhotoMetadata(webp([...ascii('VP8 '), 9, 0, 0, 0, 1]))).toEqual([
      'overlong WebP chunk at byte 12: 9 bytes run past the end of the file',
    ]);
  });

  it('finds no metadata in the real photo named by brand.yaml (NFR6.3)', async () => {
    const { data } = await loadBrandData();
    const src = data.profile.photo?.src;
    expect(src, 'brand.yaml names no photo').toBeDefined();
    const problems = findPhotoMetadata(new Uint8Array(readFileSync(src ?? '')));
    expect(problems, `${src ?? ''} carries metadata`).toEqual([]);
  });

  it('finds no metadata in any photo under src/assets (review finding 4)', () => {
    const photos = readdirSync('src/assets', { recursive: true, encoding: 'utf8' }).filter((name) =>
      /\.(?:jpe?g|webp)$/i.test(name),
    );
    expect(photos.length).toBeGreaterThan(0);
    for (const name of photos) {
      const path = join('src/assets', name);
      expect(
        findPhotoMetadata(new Uint8Array(readFileSync(path))),
        `${path} carries metadata`,
      ).toEqual([]);
    }
  });
});
