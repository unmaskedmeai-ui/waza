import { SubStrandData } from './types';

export const SQUARES_DATA: SubStrandData = {
  id: 'numbers.squares-and-square-roots',
  title: 'Squares and Square Roots',
  order: 4,
  concepts: [
    {
      id: 'numbers.squares-and-square-roots.squares-of-whole-numbers',
      title: 'Squares of Whole Numbers',
      order: 1,
      lessonNo: 'Lesson 1 of 6',
      summary: 'Find the square of whole numbers using repeated multiplication and area models.',
      narrative: 'The square of a number comes from the area of a square. If a plot is 8 m by 8 m, its area is 8 × 8 = 64 m².',
      interactiveType: 'square_numbers',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.squares-and-square-roots.squares-of-whole-numbers.explanation-1',
          paragraphs: [
            'The square of a number is the product of that number multiplied by itself: n² = n × n.',
            'Common squares: 2² = 4, 3² = 9, 4² = 16, 5² = 25, 6² = 36, 7² = 49, 8² = 64, 9² = 81, 10² = 100, 11² = 121, 12² = 144, 13² = 169.'
          ],
          diagramType: 'square-grid-8x8'
        },
        {
          type: 'examples',
          id: 'numbers.squares-and-square-roots.squares-of-whole-numbers.examples-1',
          items: [
            {
              id: 'numbers.squares-and-square-roots.squares-of-whole-numbers.examples-1.e1',
              n: 1,
              question: 'Work out the squares of: (a) 19 (b) 30',
              solution: [
                '(a) 19² = 19 × 19 = 361.',
                '(b) 30² = 30 × 30 = 900.'
              ]
            },
            {
              id: 'numbers.squares-and-square-roots.squares-of-whole-numbers.examples-1.e2',
              n: 2,
              question: 'A square field has one side measuring 6 metres. What is the area of the field?',
              solution: ['Area = side × side = 6 × 6 = 36 m².']
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.squares-and-square-roots.squares-of-whole-numbers.exercise-1',
          label: 'Exercise: Squares of Whole Numbers',
          items: [
            {
              id: 'numbers.squares-and-square-roots.squares-of-whole-numbers.exercise-1.q1',
              n: 1,
              stem: 'Work out: a) 36² b) 67² c) 81² d) 145² e) 274²',
              answer: 'a) 1,296 b) 4,489 c) 6,561 d) 21,025 e) 75,076',
              solution: [
                'a) 36 × 36 = 1,296',
                'b) 67 × 67 = 4,489',
                'c) 81 × 81 = 6,561',
                'd) 145 × 145 = 21,025',
                'e) 274 × 274 = 75,076'
              ]
            },
            {
              id: 'numbers.squares-and-square-roots.squares-of-whole-numbers.exercise-1.q2',
              n: 2,
              stem: 'A square-shaped school garden has a side length of 30 metres. What is the area of the garden?',
              answer: '900 m²',
              solution: ['Area = 30 × 30 = 900 m².']
            },
            {
              id: 'numbers.squares-and-square-roots.squares-of-whole-numbers.exercise-1.q6',
              n: 6,
              stem: 'Draw a square grid and use it to determine the square of 8 metres.',
              needsFigure: true,
              diagramType: 'square-grid-8x8',
              answer: '64 m²',
              solution: [
                'Draw an 8 × 8 grid containing 64 unit squares.',
                'Count or multiply: 8 rows of 8 squares = 64 squares.',
                'Area = 8² = 64 m².'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.squares-and-square-roots.squares-of-fractions',
      title: 'Squares of Fractions',
      order: 2,
      lessonNo: 'Lesson 2 of 6',
      summary: 'Square a fraction by multiplying numerator by numerator and denominator by denominator.',
      interactiveType: 'fractions_flip',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.squares-and-square-roots.squares-of-fractions.explanation-1',
          paragraphs: [
            'To square a fraction: (a/b)² = (a × a) / (b × b) = a² / b².',
            'For mixed fractions, convert to improper fractions first.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.squares-and-square-roots.squares-of-fractions.exercise-1',
          label: 'Exercise: Squares of Fractions',
          items: [
            {
              id: 'numbers.squares-and-square-roots.squares-of-fractions.exercise-1.q1',
              n: 1,
              stem: 'Evaluate: a) (3/4)² b) (1/6)² c) (5 1/3)² d) (11 1/2)²',
              answer: 'a) 9/16 b) 1/36 c) 28 4/9 (256/9) d) 132 1/4 (529/4)',
              solution: [
                'a) 3²/4² = 9/16.',
                'b) 1²/6² = 1/36.',
                'c) 5 1/3 = 16/3 ➔ 16²/3² = 256/9 = 28 4/9.',
                'd) 11 1/2 = 23/2 ➔ 23²/2² = 529/4 = 132 1/4.'
              ]
            },
            {
              id: 'numbers.squares-and-square-roots.squares-of-fractions.exercise-1.q2',
              n: 2,
              stem: 'Find the area of a square whose side is 7/10 m.',
              answer: '49/100 m²',
              solution: ['Area = (7/10)² = 49/100 m² (or 0.49 m²).']
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.squares-and-square-roots.squares-of-decimals',
      title: 'Squares of Decimals',
      order: 3,
      lessonNo: 'Lesson 3 of 6',
      summary: 'Square a decimal by squaring whole digits and doubling the number of decimal places.',
      interactiveType: 'place_value',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.squares-and-square-roots.squares-of-decimals.explanation-1',
          paragraphs: [
            'Squaring a decimal doubles the number of decimal places.',
            'For example: 0.4 (1 decimal place) ➔ 0.4 × 0.4 = 0.16 (2 decimal places).'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.squares-and-square-roots.squares-of-decimals.exercise-1',
          label: 'Exercise: Squares of Decimals',
          items: [
            {
              id: 'numbers.squares-and-square-roots.squares-of-decimals.exercise-1.q1',
              n: 1,
              stem: 'Evaluate: a) 0.26² b) 0.06² c) 0.75²',
              answer: 'a) 0.0676 b) 0.0036 c) 0.5625',
              solution: [
                'a) 26² = 676; double 2 decimal places to 4 ➔ 0.0676.',
                'b) 6² = 36; double 2 decimal places to 4 ➔ 0.0036.',
                'c) 75² = 5,625; double 2 decimal places to 4 ➔ 0.5625.'
              ]
            },
            {
              id: 'numbers.squares-and-square-roots.squares-of-decimals.exercise-1.q3',
              n: 3,
              stem: 'A school gardening club prepared a square flower bed with a side length of 1.35 m. Determine the area of the bed.',
              answer: '1.8225 m²',
              solution: ['Area = 1.35 × 1.35 = 1.8225 m².']
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.squares-and-square-roots.square-roots-of-whole-numbers',
      title: 'Square Roots of Whole Numbers',
      order: 4,
      lessonNo: 'Lesson 4 of 6',
      summary: 'Find the square root of perfect squares using prime factorization pairs.',
      interactiveType: 'square_numbers',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.squares-and-square-roots.square-roots-of-whole-numbers.explanation-1',
          paragraphs: [
            'The square root of a number is the factor that multiplied by itself yields the number: √a² = a.',
            'Method of prime factors: express the number as product of primes, group identical factors in pairs, and take one factor from each pair.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.squares-and-square-roots.square-roots-of-whole-numbers.exercise-1',
          label: 'Exercise: Square Roots of Whole Numbers',
          items: [
            {
              id: 'numbers.squares-and-square-roots.square-roots-of-whole-numbers.exercise-1.q1',
              n: 1,
              stem: 'Work out: a) √676 b) √81 c) √784 d) √900',
              answer: 'a) 26 b) 9 c) 28 d) 30',
              solution: [
                'a) 676 = 2² × 13² ➔ √676 = 2 × 13 = 26.',
                'b) 81 = 9² ➔ √81 = 9.',
                'c) 784 = 2⁴ × 7² ➔ √784 = 2² × 7 = 4 × 7 = 28.',
                'd) 900 = 30² ➔ √900 = 30.'
              ]
            },
            {
              id: 'numbers.squares-and-square-roots.square-roots-of-whole-numbers.exercise-1.q2',
              n: 2,
              stem: 'A square plot of land has an area of 256 m². Determine the length of one side of the plot.',
              answer: '16 m',
              solution: ['Side = √256 = 16 m.']
            },
            {
              id: 'numbers.squares-and-square-roots.square-roots-of-whole-numbers.exercise-1.q6',
              n: 6,
              stem: 'Evaluate the value of: √((36 + 64)/(169 - 144))',
              answer: '2',
              solution: [
                'Numerator: 36 + 64 = 100.',
                'Denominator: 169 − 144 = 25.',
                'Fraction = 100 / 25 = 4.',
                '√4 = 2.'
              ]
            },
            {
              id: 'numbers.squares-and-square-roots.square-roots-of-whole-numbers.exercise-1.q8',
              n: 8,
              stem: 'What is the value of √(116 + 10²)?',
              answer: '14.7 or √216 (if 116 + 10² = 116 + 100 = 216; if √(96 + 10²) = 14)',
              solution: [
                '10² = 100.',
                '116 + 100 = 216.',
                '√216 = 6√6 ≈ 14.697 (or if problem originally printed 96 + 100 = 196, √196 = 14).'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.squares-and-square-roots.square-roots-of-fractions',
      title: 'Square Roots of Fractions',
      order: 5,
      lessonNo: 'Lesson 5 of 6',
      summary: 'Compute the square root of numerator and denominator separately.',
      interactiveType: 'fractions_flip',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.squares-and-square-roots.square-roots-of-fractions.explanation-1',
          paragraphs: [
            'Rule: √(a/b) = √a / √b.',
            'For mixed numbers, always convert to improper fraction first (e.g. √(2 14/25) = √(64/25) = 8/5 = 1 3/5).'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.squares-and-square-roots.square-roots-of-fractions.exercise-1',
          label: 'Exercise: Square Roots of Fractions',
          items: [
            {
              id: 'numbers.squares-and-square-roots.square-roots-of-fractions.exercise-1.q1',
              n: 1,
              stem: 'Work out: a) √(49/64) b) √(7 9/16) c) √(12 1/4) d) √(2 14/25)',
              answer: 'a) 7/8 b) 2 3/4 (11/4) c) 3 1/2 (7/2) d) 1 3/5 (8/5)',
              solution: [
                'a) √49 / √64 = 7/8.',
                'b) 7 9/16 = 121/16 ➔ √121 / √16 = 11/4 = 2 3/4.',
                'c) 12 1/4 = 49/4 ➔ √49 / √4 = 7/2 = 3 1/2.',
                'd) 2 14/25 = 64/25 ➔ √64 / √25 = 8/5 = 1 3/5.'
              ]
            },
            {
              id: 'numbers.squares-and-square-roots.square-roots-of-fractions.exercise-1.q2',
              n: 2,
              stem: 'A square board has an area of 64/81 m². Determine the length of one side of the board.',
              answer: '8/9 m',
              solution: ['Side = √(64/81) = 8/9 m.']
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.squares-and-square-roots.square-roots-of-decimals',
      title: 'Square Roots of Decimals',
      order: 6,
      lessonNo: 'Lesson 6 of 6',
      summary: 'Count decimal places, convert to fraction over 100 or 10000, take roots, and write as decimal.',
      interactiveType: 'place_value',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.squares-and-square-roots.square-roots-of-decimals.explanation-1',
          paragraphs: [
            '1. Count decimal places (must be an even number of decimal places for perfect squares).',
            '2. Convert to fraction: decimal over 100, 10,000, etc.',
            '3. Take square roots of numerator and denominator.',
            '4. Convert the resulting fraction back to decimal form.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.squares-and-square-roots.square-roots-of-decimals.exercise-1',
          label: 'Exercise: Square Roots of Decimals',
          items: [
            {
              id: 'numbers.squares-and-square-roots.square-roots-of-decimals.exercise-1.q1',
              n: 1,
              stem: 'Evaluate: a) √156.25 b) √73.96 c) √54.76',
              answer: 'a) 12.5 b) 8.6 c) 7.4',
              solution: [
                'a) √(15625/100) = 125/10 = 12.5.',
                'b) √(7396/100) = 86/10 = 8.6.',
                'c) √(5476/100) = 74/10 = 7.4.'
              ]
            },
            {
              id: 'numbers.squares-and-square-roots.square-roots-of-decimals.exercise-1.q2',
              n: 2,
              stem: 'An artist designed a square painting for an exhibition. The painting has an area of 2.25 m². Calculate the length of one side of the painting.',
              answer: '1.5 m',
              solution: [
                'Side = √2.25 = √(225/100) = 15/10 = 1.5 m.'
              ]
            },
            {
              id: 'numbers.squares-and-square-roots.square-roots-of-decimals.exercise-1.q7',
              n: 7,
              stem: 'Evaluate the value of: √((0.36 + 0.64) ÷ (1.69 − 1.44))',
              answer: '2',
              solution: [
                'Numerator: 0.36 + 0.64 = 1.00.',
                'Denominator: 1.69 − 1.44 = 0.25.',
                '1.00 ÷ 0.25 = 4.',
                '√4 = 2.'
              ]
            }
          ]
        }
      ]
    }
  ],
  assessments: []
};
