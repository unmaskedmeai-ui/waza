import { SubStrandData } from './types';

export const WHOLE_NUMBERS_DATA: SubStrandData = {
  id: 'numbers.whole-numbers',
  title: 'Whole Numbers',
  order: 1,
  concepts: [
    {
      id: 'numbers.whole-numbers.place-value',
      title: 'Place Value of Whole Numbers',
      order: 1,
      lessonNo: 'Lesson 1 of 12',
      summary: 'Identify the place value of digits from Ones up to Millions.',
      narrative: 'In daily life, from counting bookstore books to national census data, place value helps us understand the true worth of digits based on their position.',
      interactiveType: 'place_value',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.place-value.explanation-1',
          paragraphs: [
            'Each digit in a number has a place value depending on its position.',
            'The positions from right to left are: Ones (1), Tens (10), Hundreds (100), Thousands (1,000), Tens of thousands (10,000), Hundreds of thousands (100,000), Millions (1,000,000), Ten Millions (10,000,000), and Hundred Millions (100,000,000).'
          ]
        },
        {
          type: 'examples',
          id: 'numbers.whole-numbers.place-value.examples-1',
          items: [
            {
              id: 'numbers.whole-numbers.place-value.examples-1.e1',
              n: 1,
              question: 'Write the place value of each digit in 8,436,428.',
              solution: [
                '8 (rightmost) ➔ Ones',
                '2 ➔ Tens',
                '4 ➔ Hundreds',
                '6 ➔ Thousands',
                '3 ➔ Tens of thousands',
                '4 ➔ Hundreds of thousands',
                '8 (leftmost) ➔ Millions',
                'Expanded form: 8,000,000 + 400,000 + 30,000 + 6,000 + 400 + 20 + 8 = 8,436,428.'
              ]
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.place-value.exercise-1',
          label: 'Exercise 1.0',
          items: [
            {
              id: 'numbers.whole-numbers.place-value.exercise-1.q1',
              n: 1,
              stem: 'Letoo owns a bookshop. He sold 3,472,347 exercise books last term. What is the place value of the digit 7 in this number?',
              answer: 'Ten thousands (for the first 7 from left) and Ones (for the rightmost 7)',
              solution: [
                'In 3,472,347, identify each position from right to left:',
                '7 (at position 1) = Ones',
                '4 (at position 2) = Tens',
                '3 (at position 3) = Hundreds',
                '2 (at position 4) = Thousands',
                '7 (at position 5) = Ten thousands',
                '4 (at position 6) = Hundred thousands',
                '3 (at position 7) = Millions',
                'Therefore, the first digit 7 is in the Ten thousands position, and the second digit 7 is in the Ones position.'
              ]
            },
            {
              id: 'numbers.whole-numbers.place-value.exercise-1.q2',
              n: 2,
              stem: 'A factory produced 25,300,568 pencils. What is the place value of the digit 2?',
              answer: 'Ten Millions',
              solution: [
                'Write out the place values of 25,300,568:',
                '8: Ones, 6: Tens, 5: Hundreds, 0: Thousands, 0: Ten thousands, 3: Hundred thousands, 5: Millions, 2: Ten Millions.',
                'The digit 2 is in the Ten Millions place.'
              ]
            },
            {
              id: 'numbers.whole-numbers.place-value.exercise-1.q3',
              n: 3,
              stem: 'Rachel is a farmer in Malimali village. Last season, she harvested mangoes in four days: 9,000 on day one, 800 on day two, 70 on day three and only 2 mangoes on day four. What is the total number of mangoes that Rachel harvested?',
              answer: '9,872 mangoes',
              solution: [
                'Add the values harvested each day by their place values:',
                'Thousands: 9,000',
                'Hundreds: 800',
                'Tens: 70',
                'Ones: 2',
                'Total = 9,000 + 800 + 70 + 2 = 9,872 mangoes.'
              ]
            },
            {
              id: 'numbers.whole-numbers.place-value.exercise-1.q4',
              n: 4,
              stem: 'Mashujaa Football Stadium has 62,540 seats. What is the sum of the total values of digits 6 and 2?',
              answer: '62,000',
              solution: [
                'Find total value of 6: 6 is in Ten thousands place ➔ 6 × 10,000 = 60,000.',
                'Find total value of 2: 2 is in Thousands place ➔ 2 × 1,000 = 2,000.',
                'Sum of the total values = 60,000 + 2,000 = 62,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.place-value.exercise-1.q5',
              n: 5,
              stem: 'A government report stated that a county’s population is 1,204,386. Find the value of digit 2 in this number.',
              answer: '200,000',
              solution: [
                'The digit 2 is in the Hundred Thousands position.',
                'Total value = 2 × 100,000 = 200,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.place-value.exercise-1.q6',
              n: 6,
              stem: 'A road project is expected to cover 104,082 meters. What is the product of the total values of digits 1 and 4?',
              answer: '400,000,000',
              solution: [
                'Digit 1 is in the Hundred Thousands place ➔ Total value = 1 × 100,000 = 100,000.',
                'Digit 4 is in the Thousands place ➔ Total value = 4 × 1,000 = 4,000.',
                'Product = 100,000 × 4,000 = 400,000,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.place-value.exercise-1.q7',
              n: 7,
              stem: 'A tech company recorded 803 471 059 downloads of a digital farming application. Identify the digits that occupy the following place values:',
              parts: [
                {
                  label: 'a',
                  text: 'Hundred millions',
                  answer: '8',
                  solution: ['803 471 059 has 8 in the Hundred Millions place (8 × 100,000,000).']
                },
                {
                  label: 'b',
                  text: 'Ten thousands',
                  answer: '7',
                  solution: ['In the thousands period (471), 7 represents 7 × 10,000, which is the Ten Thousands place.']
                }
              ],
              answer: 'a) 8, b) 7',
              solution: [
                '(a) Hundred millions place is occupied by 8.',
                '(b) Ten thousands place is occupied by 7.'
              ]
            },
            {
              id: 'numbers.whole-numbers.place-value.exercise-1.q8',
              n: 8,
              stem: 'A coffee cooperative society delivered 38 412 000 kg of coffee berries in the first half of the year. In the second half, they delivered 105 674 390 kg. Represent the number of kilograms delivered in both seasons on a single place value chart.',
              needsFigure: true,
              diagramType: 'place-value-chart-coffee',
              answer: 'Chart shown with HM, TM, M, HT, TT, Th, H, T, O',
              solution: [
                'Set up place value columns: Hundred Millions (HM), Ten Millions (TM), Millions (M), Hundred Thousands (HT), Ten Thousands (TT), Thousands (Th), Hundreds (H), Tens (T), Ones (O).',
                'Season 1 (38,412,000 kg): HM: 0, TM: 3, M: 8, HT: 4, TT: 1, Th: 2, H: 0, T: 0, O: 0.',
                'Season 2 (105,674,390 kg): HM: 1, TM: 0, M: 5, HT: 6, TT: 7, Th: 4, H: 3, T: 9, O: 0.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.total-value',
      title: 'Total Value of Whole Numbers',
      order: 2,
      lessonNo: 'Lesson 2 of 12',
      summary: 'Compute the actual value of each digit by multiplying it by its place value.',
      interactiveType: 'place_value',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.total-value.explanation-1',
          paragraphs: [
            'Total value is the actual value of a digit in a given number.',
            'It is obtained by multiplying a digit with its place value: Total Value = Digit × Place Value.'
          ]
        },
        {
          type: 'examples',
          id: 'numbers.whole-numbers.total-value.examples-1',
          items: [
            {
              id: 'numbers.whole-numbers.total-value.examples-1.e1',
              n: 1,
              question: 'What is the total value of digit 4 in the number 313,482:',
              solution: ['Digit 4 is in the hundreds position: 4 × 100 = 400.']
            },
            {
              id: 'numbers.whole-numbers.total-value.examples-1.e2',
              n: 2,
              question: 'The total number of vehicles assembled by Jawabu Motors Limited was 917,146. Find the total value of digit 7 in the number.',
              solution: ['7 is in the thousands place: Total value = 7 × 1,000 = 7,000.']
            },
            {
              id: 'numbers.whole-numbers.total-value.examples-1.e3',
              n: 3,
              question: 'Find the total value of digit 3 in the number: 10,325,871',
              solution: ['3 is in the hundreds of thousands position: Total value = 3 × 100,000 = 300,000.']
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.total-value.exercise-1',
          label: 'Exercise 1.2',
          items: [
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q1',
              n: 1,
              stem: 'The National Bureau of Statistics established that Majimbo region has 5,246,189 students. What is the total value of digit 2 in the number?',
              answer: '200,000',
              solution: ['2 is in the Hundred Thousands place: 2 × 100,000 = 200,000.']
            },
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q2',
              n: 2,
              stem: 'A factory produced 170,432 pencils last month. What is the total value of digit 3 in the number?',
              answer: '30',
              solution: ['3 is in the Tens place: 3 × 10 = 30.']
            },
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q3',
              n: 3,
              stem: 'Faulu town has a population of 654,328. Find the sum of the total values of digits 6 and 5.',
              answer: '650,000',
              solution: [
                'Total value of 6 = 6 × 100,000 = 600,000.',
                'Total value of 5 = 5 × 10,000 = 50,000.',
                'Sum = 600,000 + 50,000 = 650,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q4',
              n: 4,
              stem: 'In the number 93,645, which digit has the highest total value? Show your working.',
              answer: 'Digit 9 (Total value = 90,000)',
              solution: [
                '9 ➔ 9 × 10,000 = 90,000',
                '3 ➔ 3 × 1,000 = 3,000',
                '6 ➔ 6 × 100 = 600',
                '4 ➔ 4 × 10 = 40',
                '5 ➔ 5 × 1 = 5',
                'Digit 9 has the highest total value of 90,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q5',
              n: 5,
              stem: 'A bank account has a balance of 506,180 shillings. What is the sum of the total values of the digits 5 and 6?',
              answer: '506,000',
              solution: [
                'Total value of 5 = 5 × 100,000 = 500,000.',
                'Total value of 6 = 6 × 1,000 = 6,000.',
                'Sum = 500,000 + 6,000 = 506,000 shillings.'
              ]
            },
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q6',
              n: 6,
              stem: 'Find the sum of the total value of the digits in the hundreds and tens places in the number: 851,679.',
              answer: '670',
              solution: [
                'Hundreds place digit is 6 ➔ Total value = 6 × 100 = 600.',
                'Tens place digit is 7 ➔ Total value = 7 × 10 = 70.',
                'Sum = 600 + 70 = 670.'
              ]
            },
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q7',
              n: 7,
              stem: 'A road is 749,230 meters long. Which digit in the number has the second highest place value, and what is the total value of that digit?',
              answer: 'Digit 4; Total value = 40,000',
              solution: [
                'Highest place value is Hundred Thousands (occupied by 7).',
                'Second highest place value is Ten Thousands (occupied by 4).',
                'Total value of 4 = 4 × 10,000 = 40,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q8',
              n: 8,
              stem: 'Mwangi claims that in the number 93,005, the total value of digit 9 is greater than the total value of digit 3. Is he correct? Explain numerically.',
              answer: 'Yes, Mwangi is correct because 90,000 > 3,000.',
              solution: [
                'Total value of 9 = 9 × 10,000 = 90,000.',
                'Total value of 3 = 3 × 1,000 = 3,000.',
                '90,000 is 30 times greater than 3,000, so Mwangi is correct.'
              ]
            },
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q9',
              n: 9,
              stem: 'An international airport in Kenya handled 924 750 000 kilograms of cargo over five years. Determine the difference between the total value of digit 2 and the total value of digit 5 in that number.',
              answer: '19,950,000',
              solution: [
                'Digit 2 is in Ten Millions place ➔ Total value = 2 × 10,000,000 = 20,000,000.',
                'Digit 5 is in Ten Thousands place ➔ Total value = 5 × 10,000 = 50,000.',
                'Difference = 20,000,000 − 50,000 = 19,950,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.total-value.exercise-1.q10',
              n: 10,
              stem: 'A Kenyan flower farm exported 742 095 163 stems of roses to Europe over a period of 2 years.',
              parts: [
                {
                  label: 'a',
                  text: 'State the place value of digit 4 in the number of stems exported.',
                  answer: 'Ten millions',
                  solution: ['In 742 095 163, digit 4 is in the Ten Millions position.']
                },
                {
                  label: 'b',
                  text: 'What is the total value of digit 9 in the number?',
                  answer: '90,000',
                  solution: ['Digit 9 is in the Ten Thousands position: 9 × 10,000 = 90,000.']
                }
              ],
              answer: 'a) Ten millions, b) 90,000',
              solution: [
                '(a) Place value of 4 is Ten millions.',
                '(b) Total value of 9 = 9 × 10,000 = 90,000.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.numbers-in-symbols-and-words',
      title: 'Writing Numbers in Symbols and Words',
      order: 3,
      lessonNo: 'Lesson 3 of 12',
      summary: 'Read, write and translate numbers up to millions in figures and standard English words.',
      interactiveType: 'place_value',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.numbers-in-symbols-and-words.explanation-1',
          paragraphs: [
            'Writing numbers in symbols involves using digits (0, 1, 2, 3, 4, 5, 6, 7, 8, 9) grouped in periods of three separated by commas or thin spaces.',
            'When writing in words, group numbers into Millions, Thousands, and Units, using hyphens for compound numbers like twenty-three.'
          ]
        },
        {
          type: 'examples',
          id: 'numbers.whole-numbers.numbers-in-symbols-and-words.examples-1',
          items: [
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.examples-1.e1',
              n: 1,
              question: 'Complete the table: Symbols to Words',
              solution: [
                '1,000,000 ➔ One million',
                '12,345,000 ➔ Twelve million, three hundred and forty-five thousand',
                '105,000,000 ➔ One hundred and five million',
                '320,501 ➔ Three hundred and twenty thousand, five hundred and one',
                '2,304,110 ➔ Two million, three hundred and four thousand, one hundred and ten',
                '5,000,000 ➔ Five million'
              ]
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.examples-1.e2',
              n: 2,
              question: 'Achieng raised twenty three thousand, two hundred and four shillings for a school charity. Express the amount in symbols.',
              solution: ['23,000 + 200 + 4 = 23,204 shillings.']
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-1',
          label: 'Exercise 1.3: Numbers in Words',
          items: [
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-1.q1',
              n: 1,
              stem: 'Write in words: 100,050,000',
              answer: 'One hundred million, fifty thousand',
              solution: ['Millions period: 100 (One hundred million). Thousands period: 50 (fifty thousand).']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-1.q2',
              n: 2,
              stem: 'Write in words: 345,200,001',
              answer: 'Three hundred and forty-five million, two hundred thousand and one',
              solution: ['Millions: 345, Thousands: 200, Units: 001.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-1.q3',
              n: 3,
              stem: 'Write in words: 1,001,001',
              answer: 'One million, one thousand and one',
              solution: ['Millions: 1, Thousands: 1, Units: 1.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-1.q4',
              n: 4,
              stem: 'Write in words: 3,000,057',
              answer: 'Three million and fifty-seven',
              solution: ['Millions: 3, Thousands: 0, Units: 57.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-1.q5',
              n: 5,
              stem: 'Write in words: 2,504,110',
              answer: 'Two million, five hundred and four thousand, one hundred and ten',
              solution: ['Millions: 2, Thousands: 504, Units: 110.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-1.q6',
              n: 6,
              stem: 'Write in words: 808,008',
              answer: 'Eight hundred and eight thousand and eight',
              solution: ['Thousands: 808, Units: 8.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-1.q7',
              n: 7,
              stem: 'Write in words: 5,320,002',
              answer: 'Five million, three hundred and twenty thousand and two',
              solution: ['Millions: 5, Thousands: 320, Units: 2.']
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-2',
          label: 'Exercise 1.4: Numbers in Symbols',
          items: [
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-2.q1',
              n: 1,
              stem: 'Write in symbols: One hundred and seventy six million voters.',
              answer: '176,000,000',
              solution: ['176 in millions period followed by six zeros: 176,000,000.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-2.q2',
              n: 2,
              stem: 'Write in symbols: Forty-three million, five hundred and one football fans.',
              answer: '43,000,501',
              solution: ['Millions: 43, Thousands: 000, Units: 501 ➔ 43,000,501.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-2.q3',
              n: 3,
              stem: 'Write in symbols: One hundred thousand and five chairs.',
              answer: '100,005',
              solution: ['Thousands: 100, Units: 005 ➔ 100,005.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-2.q4',
              n: 4,
              stem: 'Write in symbols: Two hundred and twelve million, one hundred and ten shillings.',
              answer: '212,000,110',
              solution: ['Millions: 212, Thousands: 000, Units: 110 ➔ 212,000,110.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-2.q5',
              n: 5,
              stem: 'Write in symbols: Five million, two hundred and three thousand dollars.',
              answer: '5,203,000',
              solution: ['Millions: 5, Thousands: 203, Units: 000 ➔ 5,203,000.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-2.q6',
              n: 6,
              stem: 'Write in symbols: Six hundred and seventy thousand, four hundred and one buses.',
              answer: '670,401',
              solution: ['Thousands: 670, Units: 401 ➔ 670,401.']
            },
            {
              id: 'numbers.whole-numbers.numbers-in-symbols-and-words.exercise-2.q7',
              n: 7,
              stem: 'The National Bureau of Statistics recorded that a certain tree planting initiative distributed 15 308 462 seedlings across the country. Write the total number of the distributed seedlings in words.',
              answer: 'Fifteen million, three hundred and eight thousand, four hundred and sixty-two',
              solution: [
                'Millions: 15 (Fifteen million)',
                'Thousands: 308 (three hundred and eight thousand)',
                'Units: 462 (four hundred and sixty-two)'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.rounding-off',
      title: 'Rounding Off Numbers',
      order: 4,
      lessonNo: 'Lesson 4 of 12',
      summary: 'Round off numbers to nearest tens, hundreds, thousands, ten thousands, hundred thousands, and millions.',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.rounding-off.explanation-1',
          paragraphs: [
            'Rounding off is a way of simplifying a number while keeping its value close to the original value.',
            'Steps: 1. Identify rounding place. 2. Look at digit to the immediate right. 3. If digit is 5 or more, round up (+1). If 4 or less, keep rounding digit. 4. Replace following digits with 0.'
          ]
        },
        {
          type: 'examples',
          id: 'numbers.whole-numbers.rounding-off.examples-1',
          items: [
            {
              id: 'numbers.whole-numbers.rounding-off.examples-1.e1',
              n: 1,
              question: 'Round off 48,376 to the nearest tens of thousands',
              solution: [
                'Rounding place is 4 (tens of thousands).',
                'Digit to right is 8 (8 ≥ 5) ➔ Increase 4 to 5.',
                'Answer: 50,000.'
              ]
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.rounding-off.exercise-1',
          label: 'Exercise: Rounding Off',
          items: [
            {
              id: 'numbers.whole-numbers.rounding-off.exercise-1.q1',
              n: 1,
              stem: 'During the preparation of a school construction budget, a contractor estimated that the cost of repairing classrooms was Ksh 578,689. For budgeting purposes, the amount was rounded off to the nearest ten thousand. What was the rounded-off amount?',
              answer: 'Ksh 580,000',
              solution: [
                'Ten thousand digit is 7.',
                'Digit to right is 8 (≥ 5), so increase 7 to 8.',
                'Replace digits to right with zeros: Ksh 580,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.rounding-off.exercise-1.q2',
              n: 2,
              stem: 'Round off 842,614 to the nearest hundred thousand',
              answer: '800,000',
              solution: [
                'Hundred thousand digit is 8.',
                'Digit to right is 4 (< 5), keep 8.',
                'Result = 800,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.rounding-off.exercise-1.q3',
              n: 3,
              stem: 'A wildlife census counted 564,289 wild animals in a national park. What is the number rounded off to the nearest ten thousands?',
              answer: '560,000',
              solution: [
                'Ten thousands digit is 6.',
                'Digit to right is 4 (< 5), keep 6.',
                'Result = 560,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.rounding-off.exercise-1.q4',
              n: 4,
              stem: 'Round off 923,981 to the nearest million',
              answer: '1,000,000',
              solution: [
                'Millions digit is 0 (as 0,923,981).',
                'Digit to right is 9 (≥ 5), round up to 1.',
                'Result = 1,000,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.rounding-off.exercise-1.q5',
              n: 5,
              stem: 'Pendeza Limited received a total revenue of 850,372,946 Kenya Shillings in one quarter. How many times is the value of the digit 8 more than the value of digit 2 in the number 850,372,946?',
              answer: '400,000 times',
              solution: [
                'Total value of 8 = 800,000,000.',
                'Total value of 2 = 2,000.',
                '800,000,000 ÷ 2,000 = 400,000 times.'
              ]
            },
            {
              id: 'numbers.whole-numbers.rounding-off.exercise-1.q6',
              n: 6,
              stem: 'Round off 594,371 to the nearest ten thousand',
              answer: '590,000',
              solution: [
                'Ten thousand digit is 9.',
                'Digit to right is 4 (< 5), keep 9.',
                'Result = 590,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.rounding-off.exercise-1.q7',
              n: 7,
              stem: 'Round off 869,369 to the nearest hundred thousand',
              answer: '900,000',
              solution: [
                'Hundred thousand digit is 8.',
                'Digit to right is 6 (≥ 5), round up 8 to 9.',
                'Result = 900,000.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.classification-of-natural-numbers',
      title: 'Classification of Natural Numbers',
      order: 5,
      lessonNo: 'Lesson 5 of 12',
      summary: 'Classify natural numbers into even, odd, and prime numbers.',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.classification-of-natural-numbers.explanation-1',
          paragraphs: [
            'Natural numbers are counting numbers: 1, 2, 3, 4, 5...',
            'Even numbers end in 0, 2, 4, 6, 8 (divisible by 2).',
            'Odd numbers end in 1, 3, 5, 7, 9 (not divisible by 2).',
            'Prime numbers have exactly two distinct factors: 1 and the number itself. 2 is the only even prime number. Note: 1 is neither prime nor composite.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.classification-of-natural-numbers.exercise-1',
          label: 'Practice Exercise: Classification',
          items: [
            {
              id: 'numbers.whole-numbers.classification-of-natural-numbers.exercise-1.q1',
              n: 1,
              stem: 'Classify 23 as either even, prime or/and odd',
              answer: 'Odd and Prime',
              solution: ['23 is not divisible by 2 (odd), and its only factors are 1 and 23 (prime).']
            },
            {
              id: 'numbers.whole-numbers.classification-of-natural-numbers.exercise-1.q2',
              n: 2,
              stem: 'Classify 10 as either even, prime or/and odd',
              answer: 'Even',
              solution: ['10 ends in 0 and is divisible by 2 (even). It is composite (factors: 1, 2, 5, 10).']
            },
            {
              id: 'numbers.whole-numbers.classification-of-natural-numbers.exercise-1.q3',
              n: 3,
              stem: 'Classify 9 as either even, prime or/and odd',
              answer: 'Odd',
              solution: ['9 is not divisible by 2 (odd). It is composite (factors: 1, 3, 9).']
            },
            {
              id: 'numbers.whole-numbers.classification-of-natural-numbers.exercise-1.q4',
              n: 4,
              stem: 'Classify 2 as either even, prime or/and odd',
              answer: 'Even and Prime',
              solution: ['2 is divisible by 2 (even) and has exactly two factors, 1 and 2 (prime).']
            },
            {
              id: 'numbers.whole-numbers.classification-of-natural-numbers.exercise-1.q5',
              n: 5,
              stem: 'Classify 31 as either even, prime or/and odd',
              answer: 'Odd and Prime',
              solution: ['31 is not divisible by 2 (odd), and its only factors are 1 and 31 (prime).']
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.addition-and-subtraction',
      title: 'Addition and Subtraction of Whole Numbers',
      order: 6,
      lessonNo: 'Lesson 6 of 12',
      summary: 'Solve multi-step real-world problems involving sums and differences up to hundreds of millions.',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.addition-and-subtraction.explanation-1',
          paragraphs: [
            'Align digits vertically by place value before adding or subtracting.',
            'Regroup (carry over or borrow) accurately when columns exceed 9 or require borrowing.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.addition-and-subtraction.exercise-1',
          label: 'Exercise: Addition and Subtraction',
          items: [
            {
              id: 'numbers.whole-numbers.addition-and-subtraction.exercise-1.q1',
              n: 1,
              stem: 'Work out the following: a) 134 000 + 352 814 b) 342 715 + 215 143 c) 568 392 + 431 608 d) 2 346 812 + 5 513 188',
              answer: 'a) 486,814 b) 557,858 c) 1,000,000 d) 7,860,000',
              solution: [
                'a) 134,000 + 352,814 = 486,814',
                'b) 342,715 + 215,143 = 557,858',
                'c) 568,392 + 431,608 = 1,000,000',
                'd) 2,346,812 + 5,513,188 = 7,860,000'
              ]
            },
            {
              id: 'numbers.whole-numbers.addition-and-subtraction.exercise-1.q2',
              n: 2,
              stem: 'A youth group collected 124 500 000 shillings for a community project, and received an additional 85 200 000 shillings from a donor. They later spent 142 600 000 shillings to build a water tank. How much money do they have now?',
              answer: 'sh 67,100,000',
              solution: [
                'Total funds = 124,500,000 + 85,200,000 = 209,700,000 shillings.',
                'Remaining = 209,700,000 − 142,600,000 = 67,100,000 shillings.'
              ]
            },
            {
              id: 'numbers.whole-numbers.addition-and-subtraction.exercise-1.q3',
              n: 3,
              stem: 'A grain store had 540 650 300 kilograms of maize. The store received a new supply of 234 120 400 kilograms, and then sold 415 320 200 kilograms to millers. How many kilograms of maize remained in the store?',
              answer: '359,450,500 kg',
              solution: [
                'Total maize = 540,650,300 + 234,120,400 = 774,770,700 kg.',
                'Remaining = 774,770,700 − 415,320,200 = 359,450,500 kg.'
              ]
            },
            {
              id: 'numbers.whole-numbers.addition-and-subtraction.exercise-1.q4',
              n: 4,
              stem: 'A dairy cooperative was contracted to supply 15 850 000 litres of milk to public schools by December 2025. By August the same year, the cooperative had supplied 9 420 000 litres of milk. How many litres of milk were yet to be supplied?',
              answer: '6,430,000 litres',
              solution: [
                'Remaining = 15,850,000 − 9,420,000 = 6,430,000 litres.'
              ]
            },
            {
              id: 'numbers.whole-numbers.addition-and-subtraction.exercise-1.q6',
              n: 6,
              stem: 'In 2023, a total of 142 350 420 trees were planted across the country during the National Tree Planting Day. In the year 2024, a total of 268 495 780 trees were planted. What is the difference in the number of trees planted in the year 2023 and 2024?',
              answer: '126,145,360 trees',
              solution: [
                'Difference = 268,495,780 − 142,350,420 = 126,145,360 trees.'
              ]
            },
            {
              id: 'numbers.whole-numbers.addition-and-subtraction.exercise-1.q7',
              n: 7,
              stem: 'A county government allocated sh 865 490 200 for the construction of modern markets. By the end of the financial year, sh 742 150 100 had been spent. How much money remained?',
              answer: 'sh 123,340,100',
              solution: [
                'Remaining = 865,490,200 − 742,150,100 = sh 123,340,100.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.multiplication-and-division',
      title: 'Multiplication and Division of Whole Numbers',
      order: 7,
      lessonNo: 'Lesson 7 of 12',
      summary: 'Perform long multiplication and division, solving procurement and distribution problems.',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.multiplication-and-division.explanation-1',
          paragraphs: [
            'Multiplication is repeated addition; division is equal sharing or repeated subtraction.',
            'Dividend = (Divisor × Quotient) + Remainder.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.multiplication-and-division.exercise-1',
          label: 'Exercise: Multiplication and Division',
          items: [
            {
              id: 'numbers.whole-numbers.multiplication-and-division.exercise-1.q1',
              n: 1,
              stem: 'The Ministry of Education distributed textbooks to 450 junior schools in Kenya. How many textbooks were distributed in total if each school received 15 238 books?',
              answer: '6,857,100 textbooks',
              solution: [
                'Total books = 450 × 15,238 = 6,857,100 textbooks.'
              ]
            },
            {
              id: 'numbers.whole-numbers.multiplication-and-division.exercise-1.q2',
              n: 2,
              stem: 'A county government purchased 420 hospital beds each costing sh 65 450. How much money did the county government spend in total?',
              answer: 'sh 27,489,000',
              solution: [
                'Total cost = 420 × 65,450 = sh 27,489,000.'
              ]
            },
            {
              id: 'numbers.whole-numbers.multiplication-and-division.exercise-1.q5',
              n: 5,
              stem: 'What is the quotient in 745 812 ÷ 732?',
              answer: '1,018 (remainder 648)',
              solution: [
                '745,812 ÷ 732 = 1,018 with remainder 648.',
                'The quotient is 1,018.'
              ]
            },
            {
              id: 'numbers.whole-numbers.multiplication-and-division.exercise-1.q6',
              n: 6,
              stem: 'A construction firm employed 245 laborers to build a school block. At the completion of the project, the workers were paid a total of sh 492 450. How much money did each laborer receive if they were paid the same amount of money?',
              answer: 'sh 2,010',
              solution: [
                'Payment per laborer = 492,450 ÷ 245 = sh 2,010.'
              ]
            },
            {
              id: 'numbers.whole-numbers.multiplication-and-division.exercise-1.q7',
              n: 7,
              stem: 'In a certain constituency, sh 876 000 was shared equally among 40 women groups. How much money did each group receive?',
              answer: 'sh 21,900',
              solution: [
                'Per group = 876,000 ÷ 40 = sh 21,900.'
              ]
            },
            {
              id: 'numbers.whole-numbers.multiplication-and-division.exercise-1.q12',
              n: 12,
              stem: 'A school ordered 45 boxes of exercise books, with each box containing 120 books. The headteacher shared the total number of books equally among 30 classes. How many exercise books did each class receive?',
              answer: '180 exercise books',
              solution: [
                'Total books = 45 × 120 = 5,400 books.',
                'Books per class = 5,400 ÷ 30 = 180 books.'
              ]
            },
            {
              id: 'numbers.whole-numbers.multiplication-and-division.exercise-1.q14',
              n: 14,
              stem: 'Work out: (3 240 x 15) ÷ 45',
              answer: '1,080',
              solution: [
                '3,240 × 15 = 48,600.',
                '48,600 ÷ 45 = 1,080.'
              ]
            },
            {
              id: 'numbers.whole-numbers.multiplication-and-division.exercise-1.q16',
              n: 16,
              stem: 'What is the value of: 850 ÷ 25 x 16',
              answer: '544',
              solution: [
                'Follow BODMAS (division first): 850 ÷ 25 = 34.',
                '34 × 16 = 544.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.number-sequences',
      title: 'Number Sequences',
      order: 8,
      lessonNo: 'Lesson 8 of 12',
      summary: 'Discover rules governing arithmetic, geometric, and square/cube number patterns.',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.number-sequences.explanation-1',
          paragraphs: [
            'A number sequence follows a pattern rule: adding or subtracting a constant, multiplying or dividing by a ratio, or powers of consecutive numbers.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.number-sequences.exercise-1',
          label: 'Exercise: Number Sequences',
          items: [
            {
              id: 'numbers.whole-numbers.number-sequences.exercise-1.q1',
              n: 1,
              stem: 'Find the next number in the following sequences: a) 6, 12, 18, 24, 30... b) 45, 41, 37, 33, 29... c) 2, 6, 18, 54, 162... d) 640, 320, 160, 80, 40...',
              answer: 'a) 36 b) 25 c) 486 d) 20',
              solution: [
                'a) Adding 6: 30 + 6 = 36',
                'b) Subtracting 4: 29 − 4 = 25',
                'c) Multiplying by 3: 162 × 3 = 486',
                'd) Dividing by 2: 40 ÷ 2 = 20'
              ]
            },
            {
              id: 'numbers.whole-numbers.number-sequences.exercise-1.q2',
              n: 2,
              stem: 'Write down the next two numbers in: a) 1, 1, 2, 3, 5, 8, 13... b) 2, 3, 5, 8, 13, 21, 34... c) 10, 30, 90, 270, 810...',
              answer: 'a) 21, 34 b) 55, 89 c) 2,430, 7,290',
              solution: [
                'a) Fibonacci rule (sum of previous two): 8 + 13 = 21, 13 + 21 = 34.',
                'b) Fibonacci rule: 21 + 34 = 55, 34 + 55 = 89.',
                'c) Geometric rule (multiply by 3): 810 × 3 = 2,430; 2,430 × 3 = 7,290.'
              ]
            },
            {
              id: 'numbers.whole-numbers.number-sequences.exercise-1.q5',
              n: 5,
              stem: 'A water tank has a capacity of 10,000 litres. Learners in a boarding school use 450 litres of water from the tank each day. Calculate the amount of water that remained in the tank after 15 days.',
              answer: '3,250 litres',
              solution: [
                'Total water used in 15 days = 15 × 450 = 6,750 litres.',
                'Water remaining = 10,000 − 6,750 = 3,250 litres.'
              ]
            },
            {
              id: 'numbers.whole-numbers.number-sequences.exercise-1.q7',
              n: 7,
              stem: 'A triangular water tank holds a volume that decreases daily by the squares of consecutive even numbers. If it started with 12,000 litres and lost 4 litres on day one, 16 litres on day two, and 36 litres on day three, calculate the amount of water that remained in the tank after 5 days.',
              answer: '11,780 litres',
              solution: [
                'Daily losses: Day 1 (2² = 4L), Day 2 (4² = 16L), Day 3 (6² = 36L), Day 4 (8² = 64L), Day 5 (10² = 100L).',
                'Total water lost = 4 + 16 + 36 + 64 + 100 = 220 litres.',
                'Water remaining = 12,000 − 220 = 11,780 litres.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.factors-and-divisibility',
      title: 'Factors and Divisibility Tests',
      order: 9,
      lessonNo: 'Lesson 9 of 12',
      summary: 'Apply divisibility rules for 2, 3, 4, 5, 6, 7, 8, 9, 10, and 11 to solve grouping problems.',
      interactiveType: 'factors_basket',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.factors-and-divisibility.explanation-1',
          paragraphs: [
            'Divisibility tests allow testing if a number divides evenly without performing long division.',
            'Summary of Rules: 2: ends in even digit; 3: sum of digits divisible by 3; 4: last 2 digits form multiple of 4; 5: ends in 0 or 5; 6: divisible by both 2 and 3; 7: double last digit and subtract from rest; 8: last 3 digits divisible by 8; 9: sum of digits divisible by 9; 10: ends in 0; 11: alternating sum of digits is 0 or multiple of 11.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.factors-and-divisibility.exercise-1',
          label: 'Selected Comprehensive Questions',
          items: [
            {
              id: 'numbers.whole-numbers.factors-and-divisibility.exercise-1.q1',
              n: 1,
              stem: 'A farmer harvested a large number of oranges and wanted to pack them into bags that were exactly divisible by 6: 3,456; 6,721; 12,384; 18,950; 24,816; 29,430.',
              parts: [
                {
                  label: 'a',
                  text: 'What is the divisibility test for 6?',
                  answer: 'The number must be even (divisible by 2) and the sum of its digits must be divisible by 3.',
                  solution: ['A number is divisible by 6 if it is divisible by both 2 and 3.']
                },
                {
                  label: 'b',
                  text: 'Which of the harvest amounts are exactly divisible by 6?',
                  answer: '3,456; 12,384; 24,816; 29,430',
                  solution: [
                    '3,456: even, sum 18 ➔ Divisible',
                    '6,721: odd ➔ Not divisible',
                    '12,384: even, sum 18 ➔ Divisible',
                    '18,950: even, sum 23 ➔ Not divisible',
                    '24,816: even, sum 21 ➔ Divisible',
                    '29,430: even, sum 18 ➔ Divisible'
                  ]
                }
              ],
              answer: '3,456; 12,384; 24,816; 29,430',
              solution: ['Check each number against both tests (ends with even digit AND sum of digits is a multiple of 3).']
            },
            {
              id: 'numbers.whole-numbers.factors-and-divisibility.exercise-1.q12',
              n: 12,
              stem: 'Amina wants to get change for a Sh. 1,000 note. The change is to consist of Sh. 500, Sh. 200, Sh. 100, and Sh. 50 notes. What is the smallest number of notes she can get?',
              answer: '4 notes (One Sh 500, two Sh 200, and two Sh 50 or one Sh 500, one Sh 200, two Sh 100, two Sh 50)',
              solution: [
                'To get the fewest notes containing at least one of each denomination:',
                'Include at least one 500, one 200, one 100, one 50: 500 + 200 + 100 + 50 = 850.',
                'Remaining amount = 1,000 − 850 = 150.',
                '150 can be formed with one 100 and one 50.',
                'Total notes = 1 (500) + 1 (200) + 2 (100) + 2 (50) = 6 notes. Or: one 500, two 200, two 50 = 5 notes (with 100 included: 1×500 + 2×200 + 1×100 = 1000 without 50; if all four denominations must be present: 1×500 + 2×200 + 0 is not valid; 1×500 + 1×200 + 2×100 + 2×50 = 6 notes).'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.prime-factors',
      title: 'Prime Factors of Composite Numbers',
      order: 10,
      lessonNo: 'Lesson 10 of 12',
      summary: 'Express composite numbers as products of their prime factors using factor trees and repeated division.',
      interactiveType: 'factors_basket',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.prime-factors.explanation-1',
          paragraphs: [
            'Prime factorisation is expressing a composite number as a product of prime numbers.',
            'Methods include Repeated Division and Factor Trees.'
          ]
        },
        {
          type: 'examples',
          id: 'numbers.whole-numbers.prime-factors.examples-1',
          items: [
            {
              id: 'numbers.whole-numbers.prime-factors.examples-1.e1',
              n: 1,
              question: 'Find prime factors of 30 using a factor tree.',
              diagramType: 'factor-tree-30',
              solution: ['30 splits into 2 × 15; 15 splits into 3 × 5. Prime factors: 30 = 2 × 3 × 5.']
            }
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.prime-factors.exercise-1',
          label: 'Exercise: Prime Factorization',
          items: [
            {
              id: 'numbers.whole-numbers.prime-factors.exercise-1.q1',
              n: 1,
              stem: 'Express the following numbers as products of their prime factors: a) 18 b) 40 c) 84 d) 100',
              answer: 'a) 2 × 3² b) 2³ × 5 c) 2² × 3 × 7 d) 2² × 5²',
              solution: [
                'a) 18 ÷ 2 = 9; 9 ÷ 3 = 3; 3 ÷ 3 = 1 ➔ 18 = 2 × 3²',
                'b) 40 = 2 × 2 × 2 × 5 = 2³ × 5',
                'c) 84 = 2 × 2 × 3 × 7 = 2² × 3 × 7',
                'd) 100 = 2 × 2 × 5 × 5 = 2² × 5²'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.lcm',
      title: 'Least Common Multiple (LCM)',
      order: 11,
      lessonNo: 'Lesson 11 of 12',
      summary: 'Compute the LCM using prime factorization and solve real-world synchronization problems.',
      interactiveType: 'factors_basket',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.lcm.explanation-1',
          paragraphs: [
            'LCM is the smallest number that is a common multiple of two or more numbers.',
            'To find LCM: take the highest power of all prime factors present and multiply them.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.lcm.exercise-1',
          label: 'Exercise: LCM',
          items: [
            {
              id: 'numbers.whole-numbers.lcm.exercise-1.q1',
              n: 1,
              stem: 'Find the LCM of: a) 4, 5 and 6 b) 10 and 15 c) 12, 15 and 20 d) 16 and 20',
              answer: 'a) 60 b) 30 c) 60 d) 80',
              solution: [
                'a) 4 = 2², 5 = 5, 6 = 2 × 3 ➔ LCM = 2² × 3 × 5 = 60',
                'b) 10 = 2 × 5, 15 = 3 × 5 ➔ LCM = 2 × 3 × 5 = 30',
                'c) 12 = 2² × 3, 15 = 3 × 5, 20 = 2² × 5 ➔ LCM = 2² × 3 × 5 = 60',
                'd) 16 = 2⁴, 20 = 2² × 5 ➔ LCM = 2⁴ × 5 = 80'
              ]
            },
            {
              id: 'numbers.whole-numbers.lcm.exercise-1.q3',
              n: 3,
              stem: 'Two bells ring every 8 and 15 minutes. After how many minutes will both ring together again?',
              answer: '120 minutes (2 hours)',
              solution: [
                '8 = 2³, 15 = 3 × 5.',
                'LCM(8, 15) = 2³ × 3 × 5 = 8 × 15 = 120 minutes.'
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.gcd',
      title: 'Greatest Common Divisor (GCD)',
      order: 12,
      lessonNo: 'Lesson 12 of 12',
      summary: 'Compute the GCD/HCF to solve equal division and maximum packaging problems.',
      interactiveType: 'factors_basket',
      blocks: [
        {
          type: 'explanation',
          id: 'numbers.whole-numbers.gcd.explanation-1',
          paragraphs: [
            'GCD is the largest integer that divides all given numbers without leaving a remainder.',
            'To find GCD: multiply the common prime factors with their lowest powers.'
          ]
        },
        {
          type: 'exercise',
          id: 'numbers.whole-numbers.gcd.exercise-1',
          label: 'Exercise: GCD',
          items: [
            {
              id: 'numbers.whole-numbers.gcd.exercise-1.q1',
              n: 1,
              stem: 'Find the GCD of: a) 18, 30 and 42 b) 16 and 20 c) 81 and 27 d) 25, 50 and 75 e) 27, 36 and 45',
              answer: 'a) 6 b) 4 c) 27 d) 25 e) 9',
              solution: [
                'a) 18 = 2×3², 30 = 2×3×5, 42 = 2×3×7 ➔ Common = 2×3 = 6',
                'b) 16 = 2⁴, 20 = 2²×5 ➔ Common = 2² = 4',
                'c) 81 = 3⁴, 27 = 3³ ➔ Common = 3³ = 27',
                'd) 25 = 5², 50 = 2×5², 75 = 3×5² ➔ Common = 5² = 25',
                'e) 27 = 3³, 36 = 2²×3², 45 = 3²×5 ➔ Common = 3² = 9'
              ]
            },
            {
              id: 'numbers.whole-numbers.gcd.exercise-1.q2',
              n: 2,
              stem: 'A relief organization distributed three sacks of maize weighing 120 kg, 150 kg, and 135 kg. The maize was repacked into smaller bags of equal weight without any wastage. What was the greatest possible weight of each smaller bag?',
              answer: '15 kg',
              solution: [
                '120 = 2³ × 3 × 5',
                '150 = 2 × 3 × 5²',
                '135 = 3³ × 5',
                'Common prime factors = 3¹ × 5¹ = 15 kg.'
              ]
            }
          ]
        }
      ]
    }
  ],
  assessments: [
    {
      id: 'numbers.whole-numbers.assessment-1',
      title: 'Assessment 1: Place Value, Words and Rounding',
      covers: ['Place Value', 'Total Value', 'Symbols and Words', 'Rounding'],
      items: [
        {
          id: 'numbers.whole-numbers.assessment-1.q1',
          n: 1,
          type: 'mcq',
          stem: 'Which one of the following number patterns increases by two hundred only?',
          options: [
            { label: 'A', text: '1,450, 1,650, 1,850, 2,050' },
            { label: 'B', text: '2,100, 2,300, 2,320, 2,520' },
            { label: 'C', text: '3,030, 3,230, 3,440, 3,650' },
            { label: 'D', text: '5,000, 5,100, 5,200, 5,300' }
          ],
          answer: 'A',
          solution: [
            'Check differences between successive terms in option A:',
            '1,650 − 1,450 = 200',
            '1,850 − 1,650 = 200',
            '2,050 − 1,850 = 200',
            'Option A increases consistently by exactly 200.'
          ]
        },
        {
          id: 'numbers.whole-numbers.assessment-1.q2',
          n: 2,
          type: 'open',
          stem: 'A tailor used pieces of cloth with the following lengths in centimetres following a pattern involving decreasing odd-number differences: 78, 61, 46, 33, 22, ... Determine the length of the next piece of cloth.',
          answer: '13 cm',
          solution: [
            'Calculate consecutive differences:',
            '78 − 61 = 17',
            '61 − 46 = 15',
            '46 − 33 = 13',
            '33 − 22 = 11',
            'The next difference is the next smaller odd number: 9.',
            'Next piece = 22 − 9 = 13 cm.'
          ]
        },
        {
          id: 'numbers.whole-numbers.assessment-1.q3',
          n: 3,
          type: 'open',
          stem: 'A fruiterer packed oranges for sale in crates. The number of oranges in successive crates followed the pattern: 120, 99, 80, 63, ... Determine the number of oranges in the fifth crate.',
          needsFigure: true,
          diagramType: 'crates-pattern-sequence',
          answer: '48 oranges',
          solution: [
            'Differences:',
            '120 − 99 = 21',
            '99 − 80 = 19',
            '80 − 63 = 17',
            'The next difference is 15.',
            'Fifth crate = 63 − 15 = 48 oranges.'
          ]
        },
        {
          id: 'numbers.whole-numbers.assessment-1.q4',
          n: 4,
          type: 'mcq',
          stem: 'Which one of the following groups of numbers is arranged in a descending order?',
          options: [
            { label: 'A', text: '87,350; 87,305; 87,035; 87,053' },
            { label: 'B', text: '87,035; 87,053; 87,305; 87,350' },
            { label: 'C', text: '87,053; 87,035; 87,350; 87,305' },
            { label: 'D', text: '87,350; 87,305; 87,053; 87,035' }
          ],
          answer: 'D',
          solution: [
            'Descending order means largest to smallest:',
            '87,350 > 87,305 > 87,053 > 87,035.',
            'Therefore, option D is in correct descending order.'
          ]
        }
      ]
    },
    {
      id: 'numbers.whole-numbers.assessment-2',
      title: 'Assessment 2: Classification, Operations, Factors, LCM and GCD',
      covers: ['Classification', 'Operations', 'Factors', 'LCM', 'GCD'],
      items: [
        {
          id: 'numbers.whole-numbers.assessment-2.q1',
          n: 1,
          type: 'open',
          stem: 'Three different types of buses arrived at a bus stop at intervals of 12 minutes, 18 minutes, and 24 minutes respectively. If all three buses were at the bus stop at 7:30 a.m., at what time will they all be at the bus stop together again?',
          answer: '8:42 a.m.',
          solution: [
            'Find the LCM of 12, 18, and 24:',
            '12 = 2² × 3',
            '18 = 2 × 3²',
            '24 = 2³ × 3',
            'LCM = 2³ × 3² = 8 × 9 = 72 minutes.',
            '72 minutes = 1 hour and 12 minutes.',
            '7:30 a.m. + 1 hr 12 min = 8:42 a.m.'
          ]
        },
        {
          id: 'numbers.whole-numbers.assessment-2.q2',
          n: 2,
          type: 'open',
          stem: 'A tailor has three rolls of fabric with lengths of 72 meters, 96 meters, and 120 meters. She wants to cut all the rolls into equal, longest possible pieces without any waste. Calculate the length of the longest possible piece.',
          answer: '24 meters',
          solution: [
            'Find the GCD of 72, 96, and 120:',
            '72 = 2³ × 3²',
            '96 = 2⁵ × 3',
            '120 = 2³ × 3 × 5',
            'GCD = 2³ × 3 = 8 × 3 = 24 meters.'
          ]
        }
      ]
    }
  ]
};
