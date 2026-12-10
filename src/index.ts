
export {
  parse,
  parseWithDiagnostics,
  tokenize,
  createFumenRenderer,
  renderToSvg,
  renderToDrawings,
  embeddedTextFonts,
  ParserCompat as Parser,
  DefaultRendererCompat as DefaultRenderer
} from "./api/public-api";
export {
  toMonacoMarkers,
  registerFumenLanguage,
  analyzeAndUpdateMonacoModel
} from "./api/monaco";

export type {
  ParseMode,
  ParseOptions,
  ParseResult,
  ParserDiagnostic,
  ParserDiagnosticRelatedInfo,
  Position,
  SourceSpan,
  SyntaxToken,
  SyntaxTokenKind,
  MonacoMarkerDataLike,
  MonacoNamespaceLike,
  RendererFacade,
  RendererOptions,
  RenderResult,
  RenderSurface,
  RenderTarget
} from "./api/types";
export type { EmbeddedTextFont, RenderedDrawing } from "./api/public-api";

export { SvgCanvas, SvgContext2D, CanvasTextMeasurer, setTextMeasurer } from "./renderer/svg_canvas";
export { COLOR_PRESETS, resolveColors } from "./renderer/default_renderer";
export type { SvgCanvasOptions, SvgCommand, SvgDrawing, SvgTextMetrics, TextMeasurer } from "./renderer/svg_canvas";

export { setupHiDPICanvas } from "./renderer/graphic";

// Debug
export { getCharProfile } from "./renderer/graphic";
export { canvasTextWithBox } from "./renderer/graphic";
export { canvasText } from "./renderer/graphic";
export { getFontSizeFromHeight } from "./renderer/graphic";

// Export component classes
export {
  RehearsalGroup,
  Block,
  Measure,
  Title,
  SubTitle,
  Artist,
  Chord,
  Rest,
  LongRest,
  Comment,
  Lyric,
  Space,
  MeasureBoundary,
  MeasureBoundaryMark,
  LoopBeginMark,
  LoopEndMark,
  LoopBothMark,
  MeasureBoundaryFinMark,
  MeasureBoundaryDblSimile,
  LoopIndicator,
  Time,
  Coda,
  Segno,
  ToCoda,
  DalSegno,
  DaCapo,
  Fine,
  Simile,
  Variable,
  GenericRow
} from "./common/common";
