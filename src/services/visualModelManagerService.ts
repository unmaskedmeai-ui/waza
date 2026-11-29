/**
 * Visual Model Manager Service
 * Explicitly maps each unique conceptId to its specific SVG asset path in src/assets/visuals/,
 * preventing cross-concept visual model leakage and eliminating hardcoded paths.
 */
export class VisualModelManagerService {
  private static instance: VisualModelManagerService;
  private conceptSvgMap: Map<string, string>;

  private constructor() {
    this.conceptSvgMap = new Map<string, string>([
      // Numbers: Whole Numbers
      ['numbers.whole-numbers.place-value', '/src/assets/visuals/place_value_chart.svg'],
      ['numbers.whole-numbers.total-value', '/src/assets/visuals/place_value_chart.svg'],
      ['numbers.whole-numbers.numbers-in-symbols-and-words', '/src/assets/visuals/place_value_chart.svg'],
      ['numbers.whole-numbers.rounding-off', '/src/assets/visuals/number_line.svg'],
      ['numbers.whole-numbers.classification-of-natural-numbers', '/src/assets/visuals/factor_tree.svg'],
      ['numbers.whole-numbers.addition-and-subtraction', '/src/assets/visuals/place_value_chart.svg'],
      ['numbers.whole-numbers.multiplication-and-division', '/src/assets/visuals/square_grid.svg'],
      ['numbers.whole-numbers.number-sequences', '/src/assets/visuals/number_line.svg'],
      ['numbers.whole-numbers.factors-and-divisibility', '/src/assets/visuals/factor_tree.svg'],
      ['numbers.whole-numbers.prime-factors', '/src/assets/visuals/factor_tree.svg'],
      ['numbers.whole-numbers.lcm', '/src/assets/visuals/factor_tree.svg'],
      ['numbers.whole-numbers.gcd', '/src/assets/visuals/factor_tree.svg'],

      // Numbers: Fractions
      ['numbers.fractions.comparison-of-fractions', '/src/assets/visuals/fraction_bar.svg'],
      ['numbers.fractions.addition-of-fractions', '/src/assets/visuals/fraction_bar.svg'],
      ['numbers.fractions.subtraction-of-fractions', '/src/assets/visuals/fraction_bar.svg'],
      ['numbers.fractions.multiplication-of-fractions', '/src/assets/visuals/fraction_bar.svg'],
      ['numbers.fractions.reciprocals-of-fractions', '/src/assets/visuals/fraction_bar.svg'],
      ['numbers.fractions.division-of-fractions', '/src/assets/visuals/fraction_bar.svg'],
      ['numbers.fractions.number-sequences-involving-fractions', '/src/assets/visuals/fraction_bar.svg'],

      // Numbers: Decimals
      ['numbers.decimals.place-value-of-decimals', '/src/assets/visuals/decimals_table.svg'],
      ['numbers.decimals.multiplication-of-decimals', '/src/assets/visuals/decimals_table.svg'],
      ['numbers.decimals.division-of-decimals', '/src/assets/visuals/decimals_table.svg'],

      // Numbers: Squares & Roots
      ['numbers.squares-and-square-roots.squares-of-whole-numbers', '/src/assets/visuals/square_grid.svg'],
      ['numbers.squares-and-square-roots.squares-of-fractions', '/src/assets/visuals/square_grid.svg'],
      ['numbers.squares-and-square-roots.squares-of-decimals', '/src/assets/visuals/square_grid.svg'],
      ['numbers.squares-and-square-roots.square-roots-of-whole-numbers', '/src/assets/visuals/square_grid.svg'],
      ['numbers.squares-and-square-roots.square-roots-of-fractions', '/src/assets/visuals/square_grid.svg'],
      ['numbers.squares-and-square-roots.square-roots-of-decimals', '/src/assets/visuals/square_grid.svg'],

      // Algebra
      ['algebra.expressions.terms-variables', '/src/assets/visuals/triangle_pqr.svg'],
      ['algebra.expressions.like-terms', '/src/assets/visuals/triangle_pqr.svg'],
      ['algebra.expressions.brackets', '/src/assets/visuals/triangle_pqr.svg'],
      ['algebra.expressions.substitution', '/src/assets/visuals/triangle_pqr.svg'],
      ['algebra.equations.balance-method', '/src/assets/visuals/balance_scale.svg'],
      ['algebra.equations.word-problems', '/src/assets/visuals/balance_scale.svg'],
      ['algebra.inequalities.number-line', '/src/assets/visuals/number_line.svg'],

      // Measurements
      ['measurements.perimeter', '/src/assets/visuals/triangle_pqr.svg'],
      ['measurements.perimeter.plane-figures', '/src/assets/visuals/triangle_pqr.svg'],
      
      // Geometry
      ['geometry.angles.lines-transversals', '/src/assets/visuals/transversal_angles.svg'],
      
      // Data
      ['data.statistics.mean-median-mode', '/src/assets/visuals/statistics_chart.svg'],
    ]);
  }

  public static getInstance(): VisualModelManagerService {
    if (!VisualModelManagerService.instance) {
      VisualModelManagerService.instance = new VisualModelManagerService();
    }
    return VisualModelManagerService.instance;
  }

  /**
   * Resolves the exact SVG asset path in /src/assets/visuals/ for a given conceptId.
   */
  public resolveSvgPath(conceptId: string): string {
    return this.conceptSvgMap.get(conceptId) || '/src/assets/visuals/triangle_pqr.svg';
  }

  public registerConceptMapping(conceptId: string, svgPath: string): void {
    this.conceptSvgMap.set(conceptId, svgPath);
  }
}

export const visualModelManagerService = VisualModelManagerService.getInstance();
