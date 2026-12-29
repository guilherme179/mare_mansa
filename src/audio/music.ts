/** Partitura original. Notas em número MIDI (60 é o dó central). */
export interface Bar {
  bass: number;
  chord: readonly number[];
}

export const BARS: readonly Bar[] = [
  { bass: 36, chord: [60, 64, 67, 71] }, // C7M
  { bass: 33, chord: [57, 60, 64, 67] }, // Am7
  { bass: 29, chord: [57, 60, 64, 65] }, // F7M
  { bass: 31, chord: [55, 59, 62, 64] }, // G6
  { bass: 28, chord: [55, 59, 62, 64] }, // Em7
  { bass: 33, chord: [57, 60, 64, 67] }, // Am7
  { bass: 26, chord: [57, 60, 62, 65] }, // Dm7
  { bass: 31, chord: [55, 59, 62, 67] }, // G
];

/** [tempo dentro do compasso, nota] */
type Note = readonly [number, number];

export const MELODIES: readonly (readonly (readonly Note[])[])[] = [
  [
    [[0, 76], [1.5, 79], [2, 76], [3, 74]],
    [[0, 72], [2, 69]],
    [[0, 69], [1, 72], [2, 76], [3, 77]],
    [[0, 74]],
    [[0, 71], [1.5, 74], [2, 79], [3, 76]],
    [[0, 72], [2, 76]],
    [[0, 74], [1, 77], [2, 74], [3, 72]],
    [[0, 71], [2, 74]],
  ],
  [
    [[0, 84], [2, 83], [3, 79]],
    [[0, 81], [2.5, 76]],
    [[0, 77], [1.5, 76], [2, 72]],
    [[0, 74], [2, 79]],
    [[0, 83], [2, 79]],
    [[0, 81], [1, 79], [2, 76]],
    [[0, 77], [2, 81]],
    [[0, 79]],
  ],
];
