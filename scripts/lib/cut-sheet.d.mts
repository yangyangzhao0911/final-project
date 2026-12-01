export function figureRanges(profile: number[], count?: number, minInk?: number): [number, number][] | null;
export function splitByMinima(profile: number[], count?: number, window?: number): [number, number][] | null;
export function figureBlobs(mask: Uint8Array, w: number, h: number, count?: number): Int32Array | null;
export function cutSheet(input: string | Buffer, opts?: { count?: number; size?: number; alphaMin?: number }): Promise<Buffer[]>;
