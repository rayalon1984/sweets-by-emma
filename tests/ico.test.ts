import { describe, expect, it } from 'vitest';
import { encodeIco } from '../src/lib/ico';

describe('encodeIco', () => {
  it('writes a directory entry per PNG and appends the data', () => {
    const a = Buffer.from([1, 2, 3]);
    const b = Buffer.from([4, 5]);
    const ico = encodeIco([{ size: 16, png: a }, { size: 256, png: b }]);
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([0, 1, 2]);
    expect([ico[6], ico[7]]).toEqual([16, 16]);
    expect(ico[22]).toBe(0); // 256 is stored as 0
    expect(ico.readUInt32LE(6 + 8)).toBe(3);
    expect(ico.readUInt32LE(6 + 12)).toBe(38);
    expect(ico.readUInt32LE(22 + 12)).toBe(41);
    expect(ico.subarray(38)).toEqual(Buffer.from([1, 2, 3, 4, 5]));
  });
});
