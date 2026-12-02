// Replace this file with the output of scripts/build_subtitles.py.
export type SubWord = {w: string; s: number; e: number};
export type SubBlock = {text: string; start: number; end: number; words: SubWord[]};
export type Chunk = {text: string; start: number; end: number};

export const SUB_BLOCKS: SubBlock[] = [
  {
    text: 'ÖRNEK ALTYAZI BLOĞU',
    start: 0.2,
    end: 1.6,
    words: [
      {w: 'Örnek', s: 0.2, e: 0.65},
      {w: 'altyazı', s: 0.7, e: 1.15},
      {w: 'bloğu', s: 1.2, e: 1.6},
    ],
  },
  {
    text: 'KELİME ZAMANLARINDAN ÜRETİLİR',
    start: 1.7,
    end: 3.4,
    words: [
      {w: 'kelime', s: 1.7, e: 2.2},
      {w: 'zamanlarından', s: 2.25, e: 2.85},
      {w: 'üretilir', s: 2.9, e: 3.4},
    ],
  },
];

export const SUBS: Chunk[] = SUB_BLOCKS.map((b) => ({
  text: b.text,
  start: b.start,
  end: b.end,
}));
