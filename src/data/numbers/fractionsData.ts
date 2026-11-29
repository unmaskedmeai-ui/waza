import { SubStrandData } from './types';

export const FRACTIONS_DATA: SubStrandData = {
  id: 'numbers.fractions',
  title: 'Fractions',
  order: 2,
  concepts: [
    {
      id: 'numbers.fractions.comparison-of-fractions',
      title: 'Comparison of Fractions',
      order: 1,
      lessonNo: 'Lesson 1 of 7',
      summary: 'Compare proper and improper fractions using like denominators, like numerators, and LCM.',
      narrative: 'When two children share cakes or farmers divide parcels of land, we compare fractions to find who has the larger portion.',
      interactiveType: 'fractions_flip',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.fractions.comparison-of-fractions.explanation-1',
          paragraphs: [
            '1. Fractions having the same denominator: compare numerators. The larger numerator is greater (e.g. 5/7 > 3/7).',
            '2. Fractions having the same numerator: compare denominators. The smaller denominator gives the larger fraction (e.g. 3/5 > 3/8).',
            '3. Fractions with different numerators and denominators: find the LCM of denominators, convert to equivalent fractions, then compare numerators.'
          ]
        },
        {
          type: 'examples',
          id: 'numbers.fractions.comparison-of-fractions.examples-1',
          items: [
            {
              id: 'numbers.fractions.comparison-of-fractions.examples-1.e1',
              n: 1,
              question: 'Compare 2/3 and 3/4',
              solution: [
                'Find LCM of denominators 3 and 4: LCM(3, 4) = 12.',
                'Convert 2/3: (2 × 4)/(3 × 4) = 8/12.',
                'Convert 3/4: (3 × 3)/(4 × 3) = 9/12.',
                'Since 9/12 > 8/12, 3/4 is greater than 2/3.'
              ]
            },
            {
              id: 'numbers.fractions.comparison-of-fractions.examples-1.e2',
              n: 2,
              question: 'Two children ate parts of a cake. Brian ate 3/8 while Grace ate 1/2. Determine who ate more cake.',
              solution: [
                'Convert 1/2 to eighths: 1/2 = (1 × 4)/(2 × 4) = 4/8.',
                'Compare 4/8 and 3/8.',
                'Since 4/8 > 3/8, Grace ate more cake.'
              ]
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.fractions.comparison-of-fractions.exercise-1',
          label: 'Exercise: Comparison of Fractions',
          items: [
            {
              id: 'numbers.fractions.comparison-of-fractions.exercise-1.q1',
              n: 1,
              stem: 'Compare and write which is greater: a) 2/5 and 4/5 b) 3/10 and 3/7 c) 1/3 and 2/5 d) 5/6 and 7/8',
              answer: 'a) 4/5 b) 3/7 c) 2/5 d) 7/8',
              solution: [
                'a) Same denominator 5: 4 > 2 ➔ 4/5 is greater.',
                'b) Same numerator 3: denominator 7 < 10 ➔ 3/7 is greater.',
                'c) LCM(3, 5) = 15 ➔ 1/3 = 5/15, 2/5 = 6/15 ➔ 2/5 is greater.',
                'd) LCM(6, 8) = 24 ➔ 5/6 = 20/24, 7/8 = 21/24 ➔ 7/8 is greater.'
              ]
            },
            {
              id: 'numbers.fractions.comparison-of-fractions.exercise-1.q2',
              n: 2,
              stem: 'Mary drank 2/3 of a bottle of juice, while Peter drank 3/4 of the bottle. Who drank more juice?',
              answer: 'Peter drank more juice (3/4 > 2/3)',
              solution: [
                'LCM(3, 4) = 12.',
                'Mary: 2/3 = 8/12.',
                'Peter: 3/4 = 9/12.',
                '9/12 > 8/12, therefore Peter drank more juice.'
              ]
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.fractions.comparison-of-fractions.exercise-2',
          label: 'Exercise: Arranging in Order',
          items: [
            {
              id: 'numbers.fractions.comparison-of-fractions.exercise-2.q1',
              n: 1,
              stem: 'Arrange in ascending order: a) 11/12, 5/6, 3/4, 2/3 b) 3/5, 7/10, 18/25, 37/50',
              answer: 'a) 2/3, 3/4, 5/6, 11/12 b) 3/5, 7/10, 18/25, 37/50',
              solution: [
                'a) Common denominator 12: 2/3 = 8/12, 3/4 = 9/12, 5/6 = 10/12, 11/12 = 11/12 ➔ 2/3, 3/4, 5/6, 11/12.',
                'b) Common denominator 50: 3/5 = 30/50, 7/10 = 35/50, 18/25 = 36/50, 37/50 = 37/50 ➔ 3/5, 7/10, 18/25, 37/50.'
              ]
            },
            {
              id: 'numbers.fractions.comparison-of-fractions.exercise-2.q3',
              n: 3,
              stem: "During an Art and Craft lesson, three learners cut pieces of ribbon. Akinyi's ribbon was 5/8 m, Kiprono's was 1/2 m, and Wafula's was 3/4 m. Arrange the lengths in ascending order.",
              answer: "1/2 m, 5/8 m, 3/4 m",
              solution: [
                'Common denominator 8: Kiprono: 1/2 = 4/8 m. Akinyi: 5/8 m. Wafula: 3/4 = 6/8 m.',
                'Ascending order: 1/2 m (Kiprono), 5/8 m (Akinyi), 3/4 m (Wafula).'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.fractions.addition-of-fractions',
      title: 'Addition of Fractions',
      order: 2,
      lessonNo: 'Lesson 2 of 7',
      summary: 'Add proper, improper and mixed fractions with unlike denominators using LCM.',
      interactiveType: 'fractions_flip',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.fractions.addition-of-fractions.explanation-1',
          paragraphs: [
            'To add fractions with unlike denominators:',
            '1. Convert mixed fractions to improper fractions.',
            '2. Find the LCM of the denominators to create equivalent fractions.',
            '3. Add the numerators while keeping the common denominator.',
            '4. Simplify the final fraction to lowest terms or mixed number.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.fractions.addition-of-fractions.exercise-1',
          label: 'Exercise: Addition of Fractions',
          items: [
            {
              id: 'numbers.fractions.addition-of-fractions.exercise-1.q1',
              n: 1,
              stem: 'Work out: a) 3 1/3 + 1 1/4 b) 5 1/2 + 2/5 c) 2/3 + 4 1/6 d) 7 5/8 + 5 1/3',
              answer: 'a) 4 7/12 b) 5 9/10 c) 4 5/6 d) 12 23/24',
              solution: [
                'a) 10/3 + 5/4 = 40/12 + 15/12 = 55/12 = 4 7/12.',
                'b) 11/2 + 2/5 = 55/10 + 4/10 = 59/10 = 5 9/10.',
                'c) 2/3 + 25/6 = 4/6 + 25/6 = 29/6 = 4 5/6.',
                'd) 61/8 + 16/3 = 183/24 + 128/24 = 311/24 = 12 23/24.'
              ]
            },
            {
              id: 'numbers.fractions.addition-of-fractions.exercise-1.q2',
              n: 2,
              stem: 'Anita walked 3 1/2 km from home to the market. From the market, she walked 1 2/3 km to the library. How many kilometres did she walk altogether?',
              answer: '5 1/6 km',
              solution: [
                '3 1/2 + 1 2/3 = 7/2 + 5/3.',
                'LCM(2, 3) = 6.',
                '21/6 + 10/6 = 31/6 = 5 1/6 km.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.fractions.subtraction-of-fractions',
      title: 'Subtraction of Fractions',
      order: 3,
      lessonNo: 'Lesson 3 of 7',
      summary: 'Subtract proper and mixed fractions using common denominators.',
      interactiveType: 'fractions_flip',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.fractions.subtraction-of-fractions.explanation-1',
          paragraphs: [
            'Subtract fractions by converting mixed numbers to improper fractions, finding the common denominator via LCM, subtracting numerators, and simplifying.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.fractions.subtraction-of-fractions.exercise-1',
          label: 'Exercise: Subtraction of Fractions',
          items: [
            {
              id: 'numbers.fractions.subtraction-of-fractions.exercise-1.q1',
              n: 1,
              stem: 'A container had 7/8 litre of juice. If 3/8 litre was poured out, determine the amount of juice that remained.',
              answer: '1/2 litre (4/8 litre)',
              solution: [
                '7/8 − 3/8 = (7 − 3)/8 = 4/8 = 1/2 litre.'
              ]
            },
            {
              id: 'numbers.fractions.subtraction-of-fractions.exercise-1.q2',
              n: 2,
              stem: 'Work out: a) 6 5/6 - 2 3/8 b) 7 3/4 - 4 1/3 c) 8 2/5 - 5 4/7 d) 12 1/4 - 7 2/3',
              answer: 'a) 4 11/24 b) 3 5/12 c) 2 29/35 d) 4 7/12',
              solution: [
                'a) 41/6 − 19/8 = 164/24 − 57/24 = 107/24 = 4 11/24.',
                'b) 31/4 − 13/3 = 93/12 − 52/12 = 41/12 = 3 5/12.',
                'c) 42/5 − 39/7 = 294/35 − 195/35 = 99/35 = 2 29/35.',
                'd) 49/4 − 23/3 = 147/12 − 92/12 = 55/12 = 4 7/12.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.fractions.multiplication-of-fractions',
      title: 'Multiplication of Fractions',
      order: 4,
      lessonNo: 'Lesson 4 of 7',
      summary: 'Multiply fractions by multiplying numerators and multiplying denominators.',
      interactiveType: 'fractions_flip',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.fractions.multiplication-of-fractions.explanation-1',
          paragraphs: [
            'Key points:',
            '1. Convert mixed numbers to improper fractions.',
            '2. Multiply numerators together and denominators together: (a/b) × (c/d) = (a×c)/(b×d).',
            '3. Cross-cancel common factors before multiplying to simplify working.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.fractions.multiplication-of-fractions.exercise-1',
          label: 'Exercise: Multiplication of Fractions',
          items: [
            {
              id: 'numbers.fractions.multiplication-of-fractions.exercise-1.q1',
              n: 1,
              stem: 'Evaluate: a) 4 × 3/5 b) 1/4 × 3 1/2 c) 7/8 × 2/3',
              answer: 'a) 2 2/5 (12/5) b) 7/8 c) 7/12',
              solution: [
                'a) 4 × 3/5 = 12/5 = 2 2/5.',
                'b) 1/4 × 7/2 = 7/8.',
                'c) 7/8 × 2/3 = 14/24 = 7/12.'
              ]
            },
            {
              id: 'numbers.fractions.multiplication-of-fractions.exercise-1.q4',
              n: 4,
              stem: 'Rachel bought tomatoes at a grocery store where one kilogram cost sh 160. What was the cost of 3/4 kg of tomatoes?',
              answer: 'sh 120',
              solution: [
                'Cost = 3/4 × 160 = 3 × 40 = sh 120.'
              ]
            },
            {
              id: 'numbers.fractions.multiplication-of-fractions.exercise-1.q6',
              n: 6,
              stem: 'A square piece of cardboard has its side measuring 2/9 metres. What is the area of the cardboard?',
              answer: '4/81 m²',
              solution: [
                'Area = side × side = 2/9 × 2/9 = 4/81 m².'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.fractions.reciprocals-of-fractions',
      title: 'Reciprocals of Fractions',
      order: 5,
      lessonNo: 'Lesson 5 of 7',
      summary: 'Find the multiplicative inverse by swapping the numerator and denominator.',
      interactiveType: 'fractions_flip',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.fractions.reciprocals-of-fractions.explanation-1',
          paragraphs: [
            'A reciprocal is obtained by inverting the fraction: numerator and denominator swap positions.',
            'The product of a number and its reciprocal is always 1: (a/b) × (b/a) = 1.',
            'To find the reciprocal of a mixed number, first convert it to an improper fraction (e.g. 1 2/3 = 5/3 ➔ reciprocal is 3/5).'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.fractions.reciprocals-of-fractions.exercise-1',
          label: 'Exercise: Reciprocals',
          items: [
            {
              id: 'numbers.fractions.reciprocals-of-fractions.exercise-1.q1',
              n: 1,
              stem: 'Write the reciprocal of: a) 3/8 b) 1 1/2 c) 9 d) 3 4/7',
              answer: 'a) 8/3 (2 2/3) b) 2/3 c) 1/9 d) 7/25',
              solution: [
                'a) Swap numerator and denominator: 3/8 ➔ 8/3.',
                'b) 1 1/2 = 3/2 ➔ reciprocal is 2/3.',
                'c) 9 = 9/1 ➔ reciprocal is 1/9.',
                'd) 3 4/7 = 25/7 ➔ reciprocal is 7/25.'
              ]
            },
            {
              id: 'numbers.fractions.reciprocals-of-fractions.exercise-1.q4',
              n: 4,
              stem: 'During a school talent day, 4/9 of presentations were traditional dances. What is the reciprocal of the fraction representing the other types of presentations?',
              answer: '9/5 (1 4/5)',
              solution: [
                'Fraction of other presentations = 1 − 4/9 = 5/9.',
                'Reciprocal of 5/9 = 9/5 = 1 4/5.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.fractions.division-of-fractions',
      title: 'Division of Fractions',
      order: 6,
      lessonNo: 'Lesson 6 of 7',
      summary: 'Divide fractions by multiplying the dividend by the reciprocal of the divisor.',
      interactiveType: 'fractions_flip',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.fractions.division-of-fractions.explanation-1',
          paragraphs: [
            'Rule for division: Keep the first fraction (dividend), change division (÷) to multiplication (×), and flip the second fraction (divisor) to its reciprocal.',
            '(a/b) ÷ (c/d) = (a/b) × (d/c).'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.fractions.division-of-fractions.exercise-1',
          label: 'Exercise: Division of Fractions',
          items: [
            {
              id: 'numbers.fractions.division-of-fractions.exercise-1.q1',
              n: 1,
              stem: 'Work out: a) 1/5 ÷ 1/3 b) 3/4 ÷ 6 c) 9/16 ÷ 2 1/4 d) 1 1/3 ÷ 1 4/9 e) 45 ÷ 5/9',
              answer: 'a) 3/5 b) 1/8 c) 1/4 d) 12/13 e) 81',
              solution: [
                'a) 1/5 × 3/1 = 3/5.',
                'b) 3/4 × 1/6 = 3/24 = 1/8.',
                'c) 9/16 ÷ 9/4 = 9/16 × 4/9 = 4/16 = 1/4.',
                'd) 4/3 ÷ 13/9 = 4/3 × 9/13 = 12/13.',
                'e) 45 × 9/5 = 9 × 9 = 81.'
              ]
            },
            {
              id: 'numbers.fractions.division-of-fractions.exercise-1.q3',
              n: 3,
              stem: 'Mwende has a container that holds 5 litres of water. She uses small buckets that can each carry 1/4 litre to empty the container. Determine the number of buckets needed.',
              answer: '20 buckets',
              solution: [
                'Buckets = 5 ÷ 1/4 = 5 × 4 = 20 buckets.'
              ]
            },
            {
              id: 'numbers.fractions.division-of-fractions.exercise-1.q7',
              n: 7,
              stem: 'A baker used 15 kilograms of wheat flour to bake bread. If each loaf of bread required 3/4 of a kilogram of flour, how many loaves of bread did he bake?',
              answer: '20 loaves',
              solution: [
                'Number of loaves = 15 ÷ 3/4 = 15 × 4/3 = 5 × 4 = 20 loaves.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.fractions.number-sequences-involving-fractions',
      title: 'Number Sequences Involving Fractions',
      order: 7,
      lessonNo: 'Lesson 7 of 7',
      summary: 'Identify common differences or common ratios in sequences of fractions.',
      interactiveType: 'fractions_flip',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.fractions.number-sequences-involving-fractions.explanation-1',
          paragraphs: [
            'Write fractions with a common denominator to clearly see patterns in numerators, or identify multiplicative geometric growth in denominators.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.fractions.number-sequences-involving-fractions.exercise-1',
          label: 'Exercise: Sequences of Fractions',
          items: [
            {
              id: 'numbers.fractions.number-sequences-involving-fractions.exercise-1.q1',
              n: 1,
              stem: 'Fill in the next two numbers: a) 1/5, 2/5, 3/5... b) 4 1/2, 4, 3 1/2, 3... c) 2/3, 4/3, 6/3...',
              answer: 'a) 4/5, 1 b) 2 1/2, 2 c) 8/3 (2 2/3), 10/3 (3 1/3)',
              solution: [
                'a) Adding 1/5: 4/5, 5/5 = 1.',
                'b) Subtracting 1/2: 2 1/2, 2.',
                'c) Adding 2/3: 8/3, 10/3.'
              ]
            }
          ]
        }
      ]
    }
  ],
  assessments: [
    {
      id: 'numbers.fractions.assessment-3',
      title: 'Assessment 3: Fractions',
      covers: ['Comparison', 'Addition', 'Subtraction', 'Multiplication', 'Division', 'Sequences'],
      items: [
        {
          id: 'numbers.fractions.assessment-3.q1',
          n: 1,
          type: 'open',
          stem: 'A tailor bought a roll of fabric that was 18 3/4 metres long. She used 5 1/2 metres to make school uniforms and 4 2/3 metres for other garments.',
          parts: [
            {
              label: 'a',
              text: 'How many metres of fabric did she use in total?',
              answer: '10 1/6 metres',
              solution: ['5 1/2 + 4 2/3 = 11/2 + 14/3 = 33/6 + 28/6 = 61/6 = 10 1/6 metres.']
            },
            {
              label: 'b',
              text: 'What length of fabric remained?',
              answer: '8 7/12 metres',
              solution: [
                '18 3/4 − 10 1/6 = 75/4 − 61/6.',
                'LCM(4, 6) = 12 ➔ 225/12 − 122/12 = 103/12 = 8 7/12 metres.'
              ]
            }
          ],
          answer: 'a) 10 1/6 m, b) 8 7/12 m',
          solution: [
            '(a) Total used = 5 1/2 + 4 2/3 = 10 1/6 metres.',
            '(b) Remaining = 18 3/4 − 10 1/6 = 8 7/12 metres.'
          ]
        },
        {
          id: 'numbers.fractions.assessment-3.q5',
          n: 5,
          type: 'open',
          stem: 'A water tank had a capacity of 1200 litres. It was 5/6 full. If 3/4 of the water in the tank was used for domestic use, how many litres of water remained in the tank?',
          answer: '250 litres',
          solution: [
            'Initial water in tank = 5/6 × 1200 = 1,000 litres.',
            'Water used = 3/4 × 1,000 = 750 litres.',
            'Water remaining = 1,000 − 750 = 250 litres (or 1/4 of 1,000 = 250 litres).'
          ]
        }
      ]
    }
  ]
};
