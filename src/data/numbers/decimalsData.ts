import { SubStrandData } from './types';

export const DECIMALS_DATA: SubStrandData = {
  id: 'numbers.decimals',
  title: 'Decimals',
  order: 3,
  concepts: [
    {
      id: 'numbers.decimals.place-value-of-decimals',
      title: 'Place Value of Digits in Decimals',
      order: 1,
      lessonNo: 'Lesson 1 of 3',
      summary: 'Analyze digits after the decimal point: Tenths (0.1), Hundredths (0.01), Thousandths (0.001) and Ten-thousandths.',
      narrative: 'When measuring fuel volumes at petrol stations, stopwatch lap times in athletics, or laboratory weights, decimals provide exact precision.',
      interactiveType: 'place_value',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.decimals.place-value-of-decimals.explanation-1',
          paragraphs: [
            'In decimals, the place value indicates the position of a digit relative to the decimal point.',
            'Digits to the left represent whole numbers (Ones, Tens, Hundreds).',
            'Digits to the right represent fractional parts: Tenths (1/10 = 0.1), Hundredths (1/100 = 0.01), Thousandths (1/1000 = 0.001), and Ten-thousandths (1/10000 = 0.0001).'
          ],
          diagramType: 'decimals-place-value-table'
        },
        {
          type: 'examples',
          id: 'numbers.decimals.place-value-of-decimals.examples-1',
          items: [
            {
              id: 'numbers.decimals.place-value-of-decimals.examples-1.e1',
              n: 1,
              question: 'What is the place value of each digit in the number 534.16814?',
              solution: [
                '5 ➔ Hundreds',
                '3 ➔ Tens',
                '4 ➔ Ones',
                '. ➔ Decimal point',
                '1 (first) ➔ Tenths (0.1)',
                '6 ➔ Hundredths (0.06)',
                '8 ➔ Thousandths (0.008)',
                '1 (second) ➔ Ten-thousandths (0.0001)',
                '4 ➔ Hundred-thousandths (0.00004)'
              ],
              diagramType: 'decimals-place-value-table'
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.decimals.place-value-of-decimals.exercise-1',
          label: 'Exercise: Place Value & Total Value of Decimals',
          items: [
            {
              id: 'numbers.decimals.place-value-of-decimals.exercise-1.q1',
              n: 1,
              stem: 'Write the place values of the underlined digits: a) 72.54 (digit 4) b) 18.096 (digit 0) c) 9.342 (digit 4) d) 105.618 (digit 6)',
              answer: 'a) Hundredths b) Tenths c) Hundredths d) Tenths',
              solution: [
                'a) In 72.54, 4 is two places after decimal ➔ Hundredths.',
                'b) In 18.096, 0 is the first digit after decimal ➔ Tenths.',
                'c) In 9.342, 4 is two places after decimal ➔ Hundredths.',
                'd) In 105.618, 6 is the first digit after decimal ➔ Tenths.'
              ]
            },
            {
              id: 'numbers.decimals.place-value-of-decimals.exercise-1.q2',
              n: 2,
              stem: 'State the total values of the underlined digits: a) 45.782 (digit 7) b) 8.365 (digit 3) c) 126.409 (digit 4) d) 3.087 (digit 8)',
              answer: 'a) 0.7 (7/10) b) 0.3 (3/10) c) 0.4 (4/10) d) 0.08 (8/100)',
              solution: [
                'a) 7 × 0.1 = 0.7',
                'b) 3 × 0.1 = 0.3',
                'c) 4 × 0.1 = 0.4',
                'd) 8 × 0.01 = 0.08'
              ]
            },
            {
              id: 'numbers.decimals.place-value-of-decimals.exercise-1.q4',
              n: 4,
              stem: 'During a routine inspection, a water tank was found to contain 356.709 litres of water. How many litres of water are represented by the digit 7?',
              answer: '0.7 litres (or 7/10 litre)',
              solution: [
                'Digit 7 is in the Tenths position: 7 × 0.1 = 0.7 litres.'
              ]
            },
            {
              id: 'numbers.decimals.place-value-of-decimals.exercise-1.q6',
              n: 6,
              stem: 'Form a decimal number in which: a) 6 is in tenths, 3 in hundredths, 8 in ones. b) 5 is in thousandths, 7 in tenths, 2 in tens. c) 9 is in hundredths, 4 in ones, 1 in tenths.',
              answer: 'a) 8.63 b) 20.705 c) 4.19',
              solution: [
                'a) Ones: 8, Tenths: 6, Hundredths: 3 ➔ 8.63',
                'b) Tens: 2, Ones: 0, Tenths: 7, Hundredths: 0, Thousandths: 5 ➔ 20.705',
                'c) Ones: 4, Tenths: 1, Hundredths: 9 ➔ 4.19'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.decimals.multiplication-of-decimals',
      title: 'Multiplication of Decimals',
      order: 2,
      lessonNo: 'Lesson 2 of 3',
      summary: 'Multiply decimals by whole numbers and decimals by counting and placing decimal places.',
      interactiveType: 'place_value',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.decimals.multiplication-of-decimals.explanation-1',
          paragraphs: [
            '1. Count the total number of decimal places in both factors.',
            '2. Multiply the numbers ignoring the decimal points as whole numbers.',
            '3. Place the decimal point in the product counting from right to left equal to the total decimal places counted.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.decimals.multiplication-of-decimals.exercise-1',
          label: 'Exercise: Multiplication of Decimals',
          items: [
            {
              id: 'numbers.decimals.multiplication-of-decimals.exercise-1.q1',
              n: 1,
              stem: 'Evaluate: a) 4.3 × 8.6 b) 7.34 × 6.3 c) 5.82 × 3.5 d) 0.74 × 12.5',
              answer: 'a) 36.98 b) 46.242 c) 20.37 d) 9.25',
              solution: [
                'a) 43 × 86 = 3,698; 2 decimal places ➔ 36.98.',
                'b) 734 × 63 = 46,242; 3 decimal places ➔ 46.242.',
                'c) 582 × 35 = 20,370; 3 decimal places ➔ 20.370 = 20.37.',
                'd) 74 × 125 = 9,250; 3 decimal places ➔ 9.250 = 9.25.'
              ]
            },
            {
              id: 'numbers.decimals.multiplication-of-decimals.exercise-1.q2',
              n: 2,
              stem: 'The length of a rectangular kitchen garden is 8.45 metres. The width is 6 metres. What is the area of the kitchen garden in square metres?',
              answer: '50.7 m²',
              solution: [
                'Area = length × width = 8.45 × 6.',
                '845 × 6 = 5,070; 2 decimal places ➔ 50.70 m² = 50.7 m².'
              ]
            },
            {
              id: 'numbers.decimals.multiplication-of-decimals.exercise-1.q7',
              n: 7,
              stem: 'A farmer sold 8.5 kilograms of organic tomatoes at sh 125.50 per kilogram. Determine the total amount of money the farmer received.',
              answer: 'sh 1,066.75',
              solution: [
                '8.5 × 125.50 = 1,066.75 shillings.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.decimals.division-of-decimals',
      title: 'Division of Decimals',
      order: 3,
      lessonNo: 'Lesson 3 of 3',
      summary: 'Divide decimals by whole numbers and decimals by converting to fractional powers of 10.',
      interactiveType: 'place_value',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.decimals.division-of-decimals.explanation-1',
          paragraphs: [
            'To divide by a decimal, shift the decimal point in both divisor and dividend to make the divisor a whole number, then divide normally.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.decimals.division-of-decimals.exercise-1',
          label: 'Exercise: Division of Decimals',
          items: [
            {
              id: 'numbers.decimals.division-of-decimals.exercise-1.q1',
              n: 1,
              stem: 'Work out: a) 9.6 ÷ 6 b) 78.5 ÷ 0.5 c) 112.5 ÷ 7.5 d) 518.4 ÷ 14.4',
              answer: 'a) 1.6 b) 157 c) 15 d) 36',
              solution: [
                'a) 9.6 ÷ 6 = 1.6.',
                'b) (78.5 × 10) / (0.5 × 10) = 785 ÷ 5 = 157.',
                'c) 1125 ÷ 75 = 15.',
                'd) 5184 ÷ 144 = 36.'
              ]
            },
            {
              id: 'numbers.decimals.division-of-decimals.exercise-1.q3',
              n: 3,
              stem: 'Mwangi harvested 76.8 kg of beans from his farm. He shared the beans equally among his 6 children. How many kilograms of beans did each child get?',
              answer: '12.8 kg',
              solution: [
                '76.8 ÷ 6 = 12.8 kg per child.'
              ]
            }
          ]
        }
      ]
    }
  ],
  assessments: [
    {
      id: 'numbers.decimals.assessment-4',
      title: 'Assessment 4: Decimals',
      covers: ['Place Value', 'Multiplication', 'Division'],
      items: [
        {
          id: 'numbers.decimals.assessment-4.q1',
          n: 1,
          type: 'open',
          stem: 'A farmer harvested 350.5 kg of maize. He sold 0.6 of the harvest and kept the rest.',
          parts: [
            {
              label: 'a',
              text: 'How many kilograms of maize did the farmer sell?',
              answer: '210.3 kg',
              solution: ['350.5 × 0.6 = 210.3 kg.']
            },
            {
              label: 'b',
              text: 'What weight of maize, in kilograms, did he keep?',
              answer: '140.2 kg',
              solution: ['350.5 − 210.3 = 140.2 kg (or 350.5 × 0.4 = 140.2 kg).']
            }
          ],
          answer: 'a) 210.3 kg, b) 140.2 kg',
          solution: [
            '(a) Sold = 350.5 × 0.6 = 210.3 kg.',
            '(b) Kept = 350.5 − 210.3 = 140.2 kg.'
          ]
        },
        {
          id: 'numbers.decimals.assessment-4.q2',
          n: 2,
          type: 'open',
          stem: 'During an inter-school athletics competition, Gitonga ran 100 metres in 12.45 seconds while Kamau ran the same distance in 13.02 seconds.',
          parts: [
            {
              label: 'a',
              text: 'Determine the difference between the time taken by Gitonga and Kamau.',
              answer: '0.57 seconds',
              solution: ['13.02 − 12.45 = 0.57 seconds.']
            },
            {
              label: 'b',
              text: 'If Kinyanjui completed the race 0.8 seconds faster than Gitonga, calculate his time.',
              answer: '11.65 seconds',
              solution: ['12.45 − 0.8 = 11.65 seconds.']
            }
          ],
          answer: 'a) 0.57 s, b) 11.65 s',
          solution: [
            '(a) Difference = 13.02 − 12.45 = 0.57 seconds.',
            '(b) Kinyanjui = 12.45 − 0.8 = 11.65 seconds.'
          ]
        }
      ]
    }
  ]
};
