
type FontConf = Record<string, string>;

interface TextProfile {
  defaultTextFontConfs: FontConf[] | null;
  defaultTextSizeScale: number;
  titleFont: FontConf[] | null;
  subtitleFont: FontConf[] | null;
  artistFont: FontConf[] | null;
  annotationFont: FontConf[] | null;
  repeatMarkFont: FontConf[] | null;
  paramOverrides: Record<string, number | string> | null;
}

interface ChordProfile {
  fontSizeScale: number;
  charWidthScale: number;
  mainCharWidth: number;
  spaceCharWidth: number;
  useTextAccidentals: boolean;
  accidentalTextScaleRoot: number;
  accidentalTextScaleTension: number;
  accidentalTextScaleOnBass: number;
  rootAccWidth: number;
  tensionAccWidth: number;
  onBassAccWidth: number;
}

interface RhythmProfile {
  noteAccidentalYOffset: Record<number, number>;
  noteAccidentalHeightScale: number;
  ledgerLineLeftOffset: number;
  ledgerLineRightOffset: number;
  flagBarLengthDeltaStep: number;
  flagWidthScale: number;
  timeSigScale: number;
  timeSigLeftMargin: number;
  timeSigCenterYOffset: number;
  /** The treble clef's glyph, in staff spaces: its height, and how far it reaches above the G line it sits on. */
  gClefHeight: number;
  gClefAboveG: number;
  /** The bass clef's, and how far it reaches above the F line (the fourth from the bottom). */
  fClefHeight: number;
  fClefAboveF: number;
}

interface RestProfile {
  stackXShift: number;
  stackYShiftIn5Lines: number;
}

export interface MusicFontProfile {
  text: TextProfile;
  chord: ChordProfile;
  rhythm: RhythmProfile;
  rest: RestProfile;
}

const BRAVURA_PROFILE: MusicFontProfile = {
  text: {
    defaultTextFontConfs: null,
    defaultTextSizeScale: 1.0,
    titleFont: null,
    subtitleFont: null,
    artistFont: null,
    annotationFont: null,
    repeatMarkFont: null,
    paramOverrides: null
  },
  chord: {
    fontSizeScale: 1.0,
    charWidthScale: 0.7,
    mainCharWidth: 0.7,
    spaceCharWidth: 0.3,
    useTextAccidentals: false,
    accidentalTextScaleRoot: 0.56,
    accidentalTextScaleTension: 0.5,
    accidentalTextScaleOnBass: 0.45,
    rootAccWidth: 0.25,
    tensionAccWidth: 0.2,
    onBassAccWidth: 0.2
  },
  rhythm: {
    noteAccidentalYOffset: { 11: -0.5, 1: 0.0, 0: 0.0 },
    noteAccidentalHeightScale: 2.5,
    ledgerLineLeftOffset: -3,
    ledgerLineRightOffset: 12,
    flagBarLengthDeltaStep: 5,
    flagWidthScale: 1.1,
    timeSigScale: 1.0,
    timeSigLeftMargin: 2,
    timeSigCenterYOffset: 0,
    gClefHeight: 7.024,
    gClefAboveG: 4.392,
    fClefHeight: 3.588,
    fClefAboveF: 1.048
  },
  rest: {
    stackXShift: 2,
    stackYShiftIn5Lines: -1
  }
};

const PETALUMA_PROFILE: MusicFontProfile = {
  ...BRAVURA_PROFILE,
  text: {
    defaultTextFontConfs: [
      { "font-family": "'Petaluma Script'" },
      { "font-family": "'PetalumaScript'" },
      { "font-family": "'Petaluma Text'" },
      { "font-family": "'PetalumaText'" },
      { "font-family": "'Arial'" }
    ],
    defaultTextSizeScale: 1.02,
    // The title and the artist are in a face of their own (Righteous), in small capitals. It is
    // named upright and regular: the first weight and style named in a list are the line's.
    titleFont: [
      { "font-family": "'Righteous'", "font-weight": "normal", "font-style": "normal" },
      { "font-family": "'Petaluma Script'" },
      { "font-family": "'PetalumaScript'" },
      { "font-family": "'Times New Roman'", "font-style": "italic", "font-weight": "bold" }
    ],
    subtitleFont: [
      { "font-family": "'Petaluma Script'" },
      { "font-family": "'PetalumaScript'" },
      { "font-family": "'Petaluma Text'" },
      { "font-family": "'PetalumaText'" },
      { "font-family": "'Arial'", "font-weight": "600" }
    ],
    artistFont: [
      { "font-family": "'Righteous'", "font-weight": "normal", "font-style": "normal" },
      { "font-family": "'Petaluma Script'" },
      { "font-family": "'PetalumaScript'" },
      { "font-family": "'Petaluma Text'" },
      { "font-family": "'PetalumaText'" },
      { "font-family": "'Arial'", "font-weight": "600" }
    ],
    annotationFont: [
      { "font-family": "'Petaluma Script'" },
      { "font-family": "'PetalumaScript'" },
      { "font-family": "'Petaluma Text'" },
      { "font-family": "'PetalumaText'" },
      { "font-family": "'Arial'" }
    ],
    repeatMarkFont: [
      { "font-family": "'Petaluma Script'" },
      { "font-family": "'PetalumaScript'" },
      { "font-family": "'Petaluma Text'" },
      { "font-family": "'PetalumaText'" },
      { "font-family": "'Arial'", "font-weight": "bold" }
    ],
    paramOverrides: {
      title_font_size: 26,
      subtitle_font_size: 11,
      artist_font_size: 14,
      reharsal_mark_font_size: 12,
      // Below the taller title.
      y_subtitle_offset: 27,
      y_artist_offset: 27,
      title_caps: "small",
      artist_caps: "small",
      reharsal_mark_caps: "upper"
    }
  },
  chord: {
    fontSizeScale: 0.96,
    charWidthScale: 0.71,
    mainCharWidth: 0.71,
    spaceCharWidth: 0.25,
    useTextAccidentals: true,
    accidentalTextScaleRoot: 0.6,
    accidentalTextScaleTension: 0.52,
    accidentalTextScaleOnBass: 0.48,
    rootAccWidth: 0.42,
    tensionAccWidth: 0.36,
    onBassAccWidth: 0.36
  },
  rhythm: {
    ...BRAVURA_PROFILE.rhythm,
    timeSigScale: 1.38,
    timeSigLeftMargin: 1,
    timeSigCenterYOffset: -1,
    gClefHeight: 6.272,
    gClefAboveG: 4.036,
    fClefHeight: 2.848,
    fClefAboveF: 0.864
  }
};

const PROFILE_TABLE: Record<string, MusicFontProfile> = {
  bravura: BRAVURA_PROFILE,
  petaluma: PETALUMA_PROFILE
};

export function getMusicFontProfile(type: string): MusicFontProfile {
  const key = Object.prototype.hasOwnProperty.call(PROFILE_TABLE, type) ? type : "bravura";
  return JSON.parse(JSON.stringify(PROFILE_TABLE[key])) as MusicFontProfile;
}
