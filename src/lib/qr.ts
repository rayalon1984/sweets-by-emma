import QRCode from 'qrcode';

/** Black-on-white SVG, generated locally. Level Q survives a scuffed or greasy sticker. */
export async function qrSvg(text: string): Promise<string> {
  return (await QRCode.toString(text, { type: 'svg', errorCorrectionLevel: 'Q', margin: 2 })).trim();
}
