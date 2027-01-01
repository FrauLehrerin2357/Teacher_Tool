export type AccidentalMode = 'none' | 'single' | 'key'

export type GeneratedNote = {
  letter: string
  octave: number
  accidental: '#' | 'b' | 'bb' | 'n' | null
}

export type GeneratedWorksheet = {
  notes: GeneratedNote[]
  beatsPerMeasure: number
  measuresPerRow: number
  accidentalMode: AccidentalMode
  keySignature: string
  lowestPitch: string
  highestPitch: string
}

export type IntervalClef = 'treble' | 'bass'
export type IntervalQuality = 'perfect' | 'major' | 'minor' | 'augmented' | 'diminished'

export type GeneratedInterval = {
  size: number
  quality: IntervalQuality
  lower: GeneratedNote
  upper: GeneratedNote
}

export const intervalNames = [
  'Prime',
  'Sekunde',
  'Terz',
  'Quarte',
  'Quinte',
  'Sexte',
  'Septime',
  'Oktave',
  'None',
  'Dezime',
  'Undezime',
  'Duodezime',
]

export const intervalQualities: { value: IntervalQuality; label: string; shortLabel: string }[] = [
  { value: 'perfect', label: 'Rein', shortLabel: 'R' },
  { value: 'major', label: 'Groß', shortLabel: 'G' },
  { value: 'minor', label: 'Klein', shortLabel: 'K' },
  { value: 'augmented', label: 'Übermäßig', shortLabel: 'Ü' },
  { value: 'diminished', label: 'Vermindert', shortLabel: 'V' },
]

const naturalPitches = Array.from({ length: 5 }, (_, octaveIndex) => {
  const octave = octaveIndex + 3
  return ['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((letter) => `${letter}${octave}`)
}).flat()
const noteLetters = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

const naturalSemitones: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

const chromaticSpellings: { letter: string; accidental: GeneratedNote['accidental'] }[] = [
  { letter: 'C', accidental: null },
  { letter: 'C', accidental: '#' },
  { letter: 'D', accidental: null },
  { letter: 'E', accidental: 'b' },
  { letter: 'E', accidental: null },
  { letter: 'F', accidental: null },
  { letter: 'F', accidental: '#' },
  { letter: 'G', accidental: null },
  { letter: 'A', accidental: 'b' },
  { letter: 'A', accidental: null },
  { letter: 'B', accidental: 'b' },
  { letter: 'B', accidental: null },
]

const keySignatureAlteredLetters: Record<string, string[]> = {
  C: [],
  G: ['F'],
  D: ['F', 'C'],
  A: ['F', 'C', 'G'],
  E: ['F', 'C', 'G', 'D'],
  B: ['F', 'C', 'G', 'D', 'A'],
  'F#': ['F', 'C', 'G', 'D', 'A', 'E'],
  F: ['B'],
  Bb: ['B', 'E'],
  Eb: ['B', 'E', 'A'],
  Ab: ['B', 'E', 'A', 'D'],
  Db: ['B', 'E', 'A', 'D', 'G'],
  Gb: ['B', 'E', 'A', 'D', 'G', 'C'],
}

function pitchToMidi(pitch: string) {
  const match = /^([A-G])(\d+)$/.exec(pitch)
  if (!match) return -1
  return (Number(match[2]) + 1) * 12 + naturalSemitones[match[1]]
}

function midiToNote(midi: number): GeneratedNote {
  const pitchClass = ((midi % 12) + 12) % 12
  const spelling = chromaticSpellings[pitchClass]
  return {
    letter: spelling.letter,
    octave: Math.floor(midi / 12) - 1,
    accidental: spelling.accidental,
  }
}

function diatonicIndex(note: GeneratedNote) {
  return note.octave * 7 + noteLetters.indexOf(note.letter)
}

function diatonicNote(index: number): GeneratedNote {
  const letterIndex = ((index % 7) + 7) % 7
  return {
    letter: noteLetters[letterIndex],
    octave: Math.floor(index / 7),
    accidental: null,
  }
}

export function getIntervalQualities(size: number): IntervalQuality[] {
  const simpleSize = ((size - 1) % 7) + 1
  return [1, 4, 5].includes(simpleSize)
    ? ['perfect', 'augmented', 'diminished']
    : ['major', 'minor', 'augmented', 'diminished']
}

function qualitySemitoneAdjustment(size: number, quality: IntervalQuality) {
  const simpleSize = ((size - 1) % 7) + 1
  if (quality === 'augmented') return 1
  if (quality === 'diminished') return [1, 4, 5].includes(simpleSize) ? -1 : -2
  if (quality === 'minor') return -1
  return 0
}

function accidentalForAdjustment(adjustment: number): GeneratedNote['accidental'] {
  if (adjustment === -2) return 'bb'
  if (adjustment === -1) return 'b'
  if (adjustment === 1) return '#'
  return null
}

export function createRandomIntervals(
  count: number,
  selectedSizes: number[],
  selectedQualities: IntervalQuality[],
  clef: IntervalClef,
): GeneratedInterval[] {
  if (!Number.isInteger(count) || count < 1 || count > 64) {
    throw new Error('Die Anzahl der Intervalle muss zwischen 1 und 64 liegen.')
  }
  const sizes = [...new Set(selectedSizes)].filter((size) => Number.isInteger(size) && size >= 1 && size <= 12)
  if (sizes.length === 0) throw new Error('Wähle mindestens ein Intervall aus.')
  const qualities = [...new Set(selectedQualities)].filter((quality) => intervalQualities.some((option) => option.value === quality))
  if (qualities.length === 0) throw new Error('Wähle mindestens eine Intervallqualität aus.')
  if (sizes.some((size) => !qualities.some((quality) => getIntervalQualities(size).includes(quality)))) {
    throw new Error('Wähle für jede Intervallgröße mindestens eine passende Qualität aus.')
  }

  const lowestNote = clef === 'treble'
    ? { letter: 'C', octave: 4, accidental: null }
    : { letter: 'G', octave: 2, accidental: null }
  const lowestIndex = diatonicIndex(lowestNote)
  const highestNote = clef === 'treble'
    ? { letter: 'C', octave: 6, accidental: null }
    : { letter: 'D', octave: 4, accidental: null }
  const highestIndex = diatonicIndex(highestNote)
  const combinations = sizes.flatMap((size) => qualities
    .filter((quality) => getIntervalQualities(size).includes(quality))
    .map((quality) => ({ size, quality })))
  for (let index = combinations.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const currentCombination = combinations[index]
    combinations[index] = combinations[swapIndex]
    combinations[swapIndex] = currentCombination
  }
  const intervalCombinations = Array.from({ length: count }, (_, index) => combinations[index % combinations.length])
  for (let index = intervalCombinations.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const currentCombination = intervalCombinations[index]
    intervalCombinations[index] = intervalCombinations[swapIndex]
    intervalCombinations[swapIndex] = currentCombination
  }

  const intervals = intervalCombinations.map(({ size, quality }) => {
    const candidates = Array.from({ length: highestIndex - lowestIndex + 1 }, (_, index) => lowestIndex + index)
      .filter((index) => index + size - 1 <= highestIndex)
    const lowerIndex = candidates[Math.floor(Math.random() * candidates.length)]
    const lower = diatonicNote(lowerIndex)
    const upper = diatonicNote(lowerIndex + size - 1)
    upper.accidental = accidentalForAdjustment(qualitySemitoneAdjustment(size, quality))
    return {
      size,
      quality,
      lower,
      upper,
    }
  })
  return intervals
}

export function createRandomWorksheet(
  noteCount: number,
  beatsPerMeasure: number,
  accidentalMode: AccidentalMode,
  keySignature: string,
  lowestPitch: string,
  highestPitch: string,
  measuresPerRow: number,
): GeneratedWorksheet {
  const lowestMidi = pitchToMidi(lowestPitch)
  const highestMidi = pitchToMidi(highestPitch)
  const candidates: GeneratedNote[] = accidentalMode === 'single'
    ? Array.from({ length: highestMidi - lowestMidi + 1 }, (_, index) => midiToNote(lowestMidi + index))
    : naturalPitches
      .filter((pitch) => {
        const midi = pitchToMidi(pitch)
        return midi >= lowestMidi && midi <= highestMidi
      })
      .map((pitch) => ({
        letter: pitch[0],
        octave: Number(pitch.slice(1)),
        accidental: null,
      }))

  if (candidates.length === 0) throw new Error('Der gewählte Tonumfang enthält keine verfügbaren Noten.')

  const notes = Array.from({ length: noteCount }, () => candidates[Math.floor(Math.random() * candidates.length)])
  const alteredCandidates = candidates.filter((note) => note.accidental !== null)
  if (accidentalMode === 'single' && alteredCandidates.length > 0 && !notes.some((note) => note.accidental !== null)) {
    notes[Math.floor(Math.random() * notes.length)] = alteredCandidates[Math.floor(Math.random() * alteredCandidates.length)]
  }

  const naturalCandidates = accidentalMode === 'single'
    ? candidates.filter((note) => note.accidental === null)
    : candidates.filter((note) => keySignatureAlteredLetters[keySignature]?.includes(note.letter))
  if ((accidentalMode === 'single' || accidentalMode === 'key') && naturalCandidates.length > 0) {
    const noteIndex = accidentalMode === 'single'
      ? notes.findIndex((note) => note.accidental === null)
      : Math.floor(Math.random() * notes.length)
    const targetIndex = noteIndex >= 0 ? noteIndex : Math.floor(Math.random() * notes.length)
    const sourceNote = accidentalMode === 'single' && notes[targetIndex].accidental === null
      ? notes[targetIndex]
      : naturalCandidates[Math.floor(Math.random() * naturalCandidates.length)]
    notes[targetIndex] = { ...sourceNote, accidental: 'n' }
  }

  return {
    notes,
    beatsPerMeasure,
    measuresPerRow,
    accidentalMode,
    keySignature,
    lowestPitch,
    highestPitch,
  }
}