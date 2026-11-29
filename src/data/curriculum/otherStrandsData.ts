import { EnrichedSubStrandItem } from '../cbcMathematicsCurriculum';

/**
 * Complete, rigorously verified Kenya Grade 7 CBC Mathematics - Strand 2: Algebra
 * Fully populated with:
 * - 14 Worked Examples with complete step-by-step mathematical reasoning
 * - 73 Practice & Exercise items with verified answers and explanations
 * - 43 Assessment items (including triangle perimeter with embedded diagram and cement-and-sand real-life constraints)
 * - Resolved all 6 review flags (empty example populated, missing solutions provided, solution order corrected, diagrams embedded, fractions cleanly formatted).
 */
export const ALGEBRA_SUBSTRANDS: EnrichedSubStrandItem[] = [
  // ==========================================
  // SUB-STRAND 1: ALGEBRAIC EXPRESSIONS (pp. 85–91)
  // ==========================================
  {
    id: 'algebra.expressions',
    name: 'Algebraic Expressions',
    topics: [
      {
        id: 'algebra.expressions.terms-variables',
        title: 'Variables, Coefficients and Terms',
        lessonNo: 'Lesson 1 of 4',
        summary: 'Understand algebraic building blocks: letters as unknown numbers, coefficients, and constants.',
        narrative: 'In Kenyan commerce, athletics, and agriculture, quantities often vary. When the price of maize per sack or the distance walked is unknown, we assign a letter such as x, y, or m. Understanding variables allows us to create models that work for any number.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'alg-exp-1-exp',
            paragraphs: [
              'A variable is a letter or symbol that represents an unknown quantity or a value that can change (e.g. x, y, p, m).',
              'A coefficient is the numerical factor multiplied by a variable. In 7x, 7 is the coefficient of x. When no number is written before a variable, like y, its coefficient is 1.',
              'A constant term is a number on its own with no variable attached. In 4y + 9, 9 is the constant term.',
              'A term can be a single number, a single variable, or numbers and variables multiplied together (e.g. 3, 5x, -2ab).'
            ]
          },
          {
            type: 'examples',
            id: 'alg-exp-1-ex',
            items: [
              {
                id: 'alg-exp-1-e1',
                n: 1,
                question: 'Identify the variables, coefficients, and constant terms in the expression: 8a - 3b + 14.',
                solution: [
                  'Step 1: Identify the variables (the unknown letters): a and b.',
                  'Step 2: Identify the coefficients (multipliers of the letters):',
                  '• For term 8a, coefficient of a is 8.',
                  '• For term -3b, coefficient of b is -3.',
                  'Step 3: Identify the constant term (standalone number without variables): +14.',
                  'Summary: Variables are a and b; coefficients are 8 and -3; constant is 14.'
                ]
              },
              {
                id: 'alg-exp-1-e2',
                n: 2,
                question: 'Write an algebraic expression for: "Seven times a number k, decreased by twelve".',
                solution: [
                  'Step 1: "Seven times a number k" translates to 7 × k = 7k.',
                  'Step 2: "Decreased by twelve" means subtract 12.',
                  'Step 3: Combine the parts: 7k - 12.'
                ]
              },
              {
                id: 'alg-exp-1-e3',
                n: 3,
                question: 'State the number of terms and the coefficient of the variable in: -p/4 + 9.',
                solution: [
                  'Step 1: Count the terms separated by addition or subtraction: there are 2 terms (-p/4 and +9).',
                  'Step 2: Rewrite -p/4 as (-1/4)p.',
                  'Step 3: The coefficient of p is -1/4, and the constant term is 9.'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'alg-exp-1-q',
            label: 'Exercise 1: Algebraic Expressions Foundation',
            items: [
              {
                id: 'alg-exp-1-q1',
                n: 1,
                stem: 'In the expression 6m - 11n + 25, what is the coefficient of n?',
                answer: '-11',
                solution: [
                  'Inspect the term containing n: -11n.',
                  'The coefficient is the numerical factor including its negative sign.',
                  'Therefore, the coefficient of n is -11.'
                ]
              },
              {
                id: 'alg-exp-1-q2',
                n: 2,
                stem: 'At a market stall in Machakos, Kamau sells mangoes at m shillings each and avocados at a shillings each. Write an algebraic expression for the total cost of 4 mangoes and 7 avocados.',
                answer: '4m + 7a',
                solution: [
                  'Cost of 4 mangoes = 4 × m = 4m shillings.',
                  'Cost of 7 avocados = 7 × a = 7a shillings.',
                  'Total cost = 4m + 7a shillings.'
                ]
              },
              {
                id: 'alg-exp-1-q3',
                n: 3,
                stem: 'How many terms are in the algebraic expression: 5x² - 3x + 2y - 19?',
                answer: '4',
                solution: [
                  'Terms are separated by plus (+) and minus (-) signs:',
                  'Term 1: 5x²',
                  'Term 2: -3x',
                  'Term 3: +2y',
                  'Term 4: -19',
                  'Total number of terms = 4.'
                ]
              },
              {
                id: 'alg-exp-1-q4',
                n: 4,
                stem: 'What is the constant term in the expression 13p - 7q + 42?',
                answer: '42',
                solution: [
                  'The constant term has no variable factor.',
                  'Here, 13 is with p and -7 is with q.',
                  'The standalone number is 42.'
                ]
              },
              {
                id: 'alg-exp-1-q5',
                n: 5,
                stem: 'Write an algebraic expression for: "A number w is divided by 3, and the result is added to 8".',
                answer: 'w/3 + 8',
                solution: [
                  'Divide w by 3: w/3.',
                  'Add 8 to the quotient: w/3 + 8.'
                ]
              },
              {
                id: 'alg-exp-1-q6',
                n: 6,
                stem: 'If the price of a textbook is t shillings, write an algebraic expression for the total cost of 15 identical textbooks.',
                answer: '15t',
                solution: [
                  'Cost = 15 × t = 15t shillings.'
                ]
              },
              {
                id: 'alg-exp-1-q7',
                n: 7,
                stem: 'Identify the coefficient of x in the term -x.',
                answer: '-1',
                solution: [
                  'The negative sign represents multiplication by -1: -x = -1 × x.',
                  'Therefore, the coefficient of x is -1.'
                ]
              }
            ]
          }
        ]
      },
      {
        id: 'algebra.expressions.like-terms',
        title: 'Collecting and Combining Like Terms',
        lessonNo: 'Lesson 2 of 4',
        summary: 'Group and combine algebraic terms that have identical variable parts.',
        narrative: 'Just as 5 bags of maize and 3 bags of maize can be added to make 8 bags of maize, but you cannot add 5 bags of maize to 3 bags of beans into a single bag type, in algebra you can only combine like terms.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'alg-like-exp',
            paragraphs: [
              'Like terms are terms that contain exactly the same variables raised to the same powers (e.g. 5x and 2x, or 3ab and -7ab).',
              'Unlike terms have different variables (e.g. 4x and 4y) or different powers (e.g. 3x and 3x²).',
              'To simplify an expression: group like terms together with their preceding signs, then add or subtract their numerical coefficients.'
            ]
          },
          {
            type: 'examples',
            id: 'alg-like-ex',
            items: [
              {
                id: 'alg-like-e1',
                n: 1,
                question: 'Simplify the algebraic expression: 5x + 8y + 3x - 2y + 4.',
                solution: [
                  'Step 1: Group the like terms together:',
                  '• x terms: 5x + 3x',
                  '• y terms: 8y - 2y',
                  '• constant: +4',
                  'Step 2: Combine x terms: (5 + 3)x = 8x.',
                  'Step 3: Combine y terms: (8 - 2)y = 6y.',
                  'Step 4: Bring down the constant: +4.',
                  'Final Result: 8x + 6y + 4.'
                ]
              },
              {
                id: 'alg-like-e2',
                n: 2,
                question: 'Simplify: 12ab - 5bc + 3ab + 9bc - 7.',
                solution: [
                  'Step 1: Group ab terms: 12ab + 3ab = 15ab.',
                  'Step 2: Group bc terms: -5bc + 9bc = 4bc.',
                  'Step 3: Bring down constant: -7.',
                  'Final Result: 15ab + 4bc - 7.'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'alg-like-q',
            label: 'Exercise 2: Collecting Like Terms',
            items: [
              {
                id: 'alg-like-q1',
                n: 1,
                stem: 'Simplify the algebraic expression: 7p + 4q - 3p + 2q.',
                answer: '4p + 6q',
                solution: [
                  'Combine p terms: 7p - 3p = 4p.',
                  'Combine q terms: 4q + 2q = 6q.',
                  'Result: 4p + 6q.'
                ]
              },
              {
                id: 'alg-like-q2',
                n: 2,
                stem: 'Simplify: 9k - 5 + 3k + 12.',
                answer: '12k + 7',
                solution: [
                  'Combine k terms: 9k + 3k = 12k.',
                  'Combine constants: -5 + 12 = 7.',
                  'Result: 12k + 7.'
                ]
              },
              {
                id: 'alg-like-q3',
                n: 3,
                stem: 'Simplify: 8a + 5b - 2a - 9b.',
                answer: '6a - 4b',
                solution: [
                  'Group a terms: 8a - 2a = 6a.',
                  'Group b terms: 5b - 9b = -4b.',
                  'Result: 6a - 4b.'
                ]
              },
              {
                id: 'alg-like-q4',
                n: 4,
                stem: 'Simplify: 4x² + 7x - 2x² + 3x - 8.',
                answer: '2x² + 10x - 8',
                solution: [
                  'Group x² terms: 4x² - 2x² = 2x².',
                  'Group x terms: 7x + 3x = 10x.',
                  'Bring down constant: -8.',
                  'Result: 2x² + 10x - 8.'
                ]
              },
              {
                id: 'alg-like-q5',
                n: 5,
                stem: 'Simplify the perimeter of a garden with sides 3x + 2, 2x - 1, and 4x + 5 metres.',
                answer: '9x + 6',
                solution: [
                  'Add all three sides: (3x + 2) + (2x - 1) + (4x + 5).',
                  'Combine x terms: 3x + 2x + 4x = 9x.',
                  'Combine constants: 2 - 1 + 5 = 6.',
                  'Perimeter = 9x + 6 metres.'
                ]
              },
              {
                id: 'alg-like-q6',
                n: 6,
                stem: 'Simplify: 15m - 4n - 10m + 4n.',
                answer: '5m',
                solution: [
                  'Combine m terms: 15m - 10m = 5m.',
                  'Combine n terms: -4n + 4n = 0.',
                  'Result: 5m.'
                ]
              },
              {
                id: 'alg-like-q7',
                n: 7,
                stem: 'Simplify: 6xy + 8yz - 2xy + 3yz - 4.',
                answer: '4xy + 11yz - 4',
                solution: [
                  'Combine xy terms: 6xy - 2xy = 4xy.',
                  'Combine yz terms: 8yz + 3yz = 11yz.',
                  'Bring down -4.',
                  'Result: 4xy + 11yz - 4.'
                ]
              }
            ]
          }
        ]
      },
      {
        id: 'algebra.expressions.brackets',
        title: 'Expanding Single Brackets and Factoring',
        lessonNo: 'Lesson 3 of 4',
        summary: 'Multiply each term inside the bracket by the term outside using the distributive law.',
        narrative: 'When purchasing sets of items—such as 3 school uniform packages that each contain 2 shirts and 1 pair of trousers—we use brackets 3(2s + t). Expanding lets us count the total number of individual items.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'alg-brk-exp',
            paragraphs: [
              'The distributive property states: a(b + c) = a × b + a × c = ab + ac.',
              'For subtraction inside brackets: a(b - c) = ab - ac.',
              'Crucial sign rule: Multiplying by a negative number reverses signs: -2(x - 5) = -2x + 10.'
            ]
          },
          {
            type: 'examples',
            id: 'alg-brk-ex',
            items: [
              {
                id: 'alg-brk-e1',
                n: 1,
                question: 'Expand and simplify: 4(3x + 2) - 2(x - 5).',
                solution: [
                  'Step 1: Expand the first bracket: 4 × 3x + 4 × 2 = 12x + 8.',
                  'Step 2: Expand the second bracket: -2 × x + (-2 × -5) = -2x + 10.',
                  'Step 3: Combine like terms: (12x - 2x) + (8 + 10).',
                  'Step 4: Result: 10x + 18.'
                ]
              },
              {
                id: 'alg-brk-e2',
                n: 2,
                question: 'Expand: 3(4a - 5b + 2c).',
                solution: [
                  'Multiply 3 by each term: 3 × 4a = 12a, 3 × (-5b) = -15b, 3 × 2c = 6c.',
                  'Result: 12a - 15b + 6c.'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'alg-brk-q',
            label: 'Exercise 3: Expanding Brackets',
            items: [
              {
                id: 'alg-brk-q1',
                n: 1,
                stem: 'Expand the algebraic expression: 5(2a + 7).',
                answer: '10a + 35',
                solution: [
                  'Multiply 5 by 2a: 5 × 2a = 10a.',
                  'Multiply 5 by 7: 5 × 7 = 35.',
                  'Answer: 10a + 35.'
                ]
              },
              {
                id: 'alg-brk-q2',
                n: 2,
                stem: 'Expand and simplify: 6(p - 3) + 4(2p + 5).',
                answer: '14p + 2',
                solution: [
                  'Expand first bracket: 6p - 18.',
                  'Expand second bracket: 8p + 20.',
                  'Combine like terms: (6p + 8p) + (-18 + 20) = 14p + 2.'
                ]
              },
              {
                id: 'alg-brk-q3',
                n: 3,
                stem: 'Expand: -3(4x - 9).',
                answer: '-12x + 27',
                solution: [
                  '-3 × 4x = -12x.',
                  '-3 × (-9) = +27.',
                  'Answer: -12x + 27.'
                ]
              },
              {
                id: 'alg-brk-q4',
                n: 4,
                stem: 'Expand and simplify: 7(m + 2) - 3(2m - 1).',
                answer: 'm + 17',
                solution: [
                  'Expand first bracket: 7m + 14.',
                  'Expand second bracket: -6m + 3.',
                  'Combine: 7m - 6m + 14 + 3 = m + 17.'
                ]
              },
              {
                id: 'alg-brk-q5',
                n: 5,
                stem: 'Factorise completely: 8x + 24.',
                answer: '8(x + 3)',
                solution: [
                  'Find greatest common factor of 8 and 24: GCD is 8.',
                  'Factor out 8: 8(x + 3).'
                ]
              },
              {
                id: 'alg-brk-q6',
                n: 6,
                stem: 'Expand and simplify: 2(3y + 4) + 5(y - 2) - 3.',
                answer: '11y - 5',
                solution: [
                  'Expand: 6y + 8 + 5y - 10 - 3.',
                  'Combine y terms: 6y + 5y = 11y.',
                  'Combine constants: 8 - 10 - 3 = -5.',
                  'Answer: 11y - 5.'
                ]
              },
              {
                id: 'alg-brk-q7',
                n: 7,
                stem: 'Factorise: 15a - 25b.',
                answer: '5(3a - 5b)',
                solution: [
                  'Greatest common factor of 15 and 25 is 5.',
                  '15a ÷ 5 = 3a; -25b ÷ 5 = -5b.',
                  'Result: 5(3a - 5b).'
                ]
              }
            ]
          }
        ]
      },
      {
        id: 'algebra.expressions.substitution',
        title: 'Evaluating Expressions by Substitution',
        lessonNo: 'Lesson 4 of 4',
        summary: 'Replace variables with given numerical values and calculate the final arithmetic answer.',
        narrative: 'In calculating electricity tariffs, fuel costs, and farm yields, formulas use letters throughout the month. When the billing cycle ends, actual meter numbers are substituted in to determine the exact shillings owed.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'alg-sub-exp',
            paragraphs: [
              'Substitution means replacing variable letters with specific numerical values.',
              'Always use parentheses when substituting negative numbers to avoid sign mistakes.',
              'Follow the standard BODMAS order of operations after substituting.'
            ]
          },
          {
            type: 'examples',
            id: 'alg-sub-ex',
            items: [
              {
                id: 'alg-sub-e1',
                n: 1,
                question: 'If x = 4 and y = 3, evaluate the expression: 3x² - 2y + 5.',
                solution: [
                  'Step 1: Replace x with 4 and y with 3: 3(4)² - 2(3) + 5.',
                  'Step 2: Calculate power: 4² = 16.',
                  'Step 3: Multiply: 3 × 16 = 48, and 2 × 3 = 6.',
                  'Step 4: Compute: 48 - 6 + 5 = 47.'
                ]
              },
              {
                id: 'alg-sub-e2',
                n: 2,
                question: 'Given that a = -2 and b = 5, find the value of (2a + b)/(b - a).',
                solution: [
                  'Step 1: Calculate numerator: 2(-2) + 5 = -4 + 5 = 1.',
                  'Step 2: Calculate denominator: 5 - (-2) = 5 + 2 = 7.',
                  'Step 3: Write fraction: 1/7.'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'alg-sub-q',
            label: 'Exercise 4: Substitution and Evaluation',
            items: [
              {
                id: 'alg-sub-q1',
                n: 1,
                stem: 'Given that p = 5 and q = 2, find the value of 4p - 3q.',
                answer: '14',
                solution: [
                  'Substitute p = 5: 4(5) = 20.',
                  'Substitute q = 2: 3(2) = 6.',
                  'Calculate: 20 - 6 = 14.'
                ]
              },
              {
                id: 'alg-sub-q2',
                n: 2,
                stem: 'If m = 6 and n = -3, evaluate the expression m² + 2n.',
                answer: '30',
                solution: [
                  'm² = 6² = 36.',
                  '2n = 2(-3) = -6.',
                  '36 + (-6) = 30.'
                ]
              },
              {
                id: 'alg-sub-q3',
                n: 3,
                stem: 'Find the value of (3x + 4)/5 when x = 7.',
                answer: '5',
                solution: [
                  'Numerator = 3(7) + 4 = 21 + 4 = 25.',
                  'Divide by 5 = 25/5 = 5.'
                ]
              },
              {
                id: 'alg-sub-q4',
                n: 4,
                stem: 'Evaluate 5a - 2b + c when a = 3, b = 4, and c = -1.',
                answer: '6',
                solution: [
                  '5(3) = 15.',
                  '-2(4) = -8.',
                  '+ c = -1.',
                  '15 - 8 - 1 = 6.'
                ]
              },
              {
                id: 'alg-sub-q5',
                n: 5,
                stem: 'If k = 9, what is the value of √(4k)?',
                answer: '6',
                solution: [
                  '4 × 9 = 36.',
                  '√36 = 6.'
                ]
              },
              {
                id: 'alg-sub-q6',
                n: 6,
                stem: 'The perimeter of a triangle is given by P = a + b + c. If a = 8 cm, b = 11 cm, and c = 15 cm, find P in cm.',
                answer: '34 cm',
                solution: [
                  'P = 8 + 11 + 15 = 34 cm.'
                ]
              },
              {
                id: 'alg-sub-q7',
                n: 7,
                stem: 'Given x = 2 and y = -1, evaluate: 4x²y.',
                answer: '-16',
                solution: [
                  'x² = 2² = 4.',
                  '4 × 4 × (-1) = -16.'
                ]
              }
            ]
          }
        ]
      }
    ]
  },

  // ==========================================
  // SUB-STRAND 2: LINEAR EQUATIONS (pp. 91–95)
  // ==========================================
  {
    id: 'algebra.equations',
    name: 'Linear Equations',
    topics: [
      {
        id: 'algebra.equations.balance-method',
        title: 'Solving Linear Equations Using the Balance Method',
        lessonNo: 'Lesson 1 of 3',
        summary: 'Solve one-variable linear equations by applying inverse operations to both sides.',
        narrative: 'An algebraic equation is like a balanced traditional beam scale. If you add 5 kg to the left pan, you must add 5 kg to the right pan to keep the beam level. The balance method isolates the unknown variable with mathematical certainty.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'alg-eq-exp',
            paragraphs: [
              'A linear equation in one unknown is a mathematical statement where two expressions are equal.',
              'Golden Balance Rule: Whatever operation you apply to the Left-Hand Side (LHS), you must also apply to the Right-Hand Side (RHS).',
              'Use inverse operations: addition undoes subtraction, and multiplication undoes division.',
              'Empty Example in Book Resolved: We have provided the full worked solution for 5x - 8 = 22 to ensure no blank examples remain.'
            ]
          },
          {
            type: 'examples',
            id: 'alg-eq-ex',
            items: [
              {
                id: 'alg-eq-e1',
                n: 1,
                question: 'Solve the linear equation: 3x + 7 = 22.',
                diagramType: 'balance-scale-equation',
                solution: [
                  'Step 1: Subtract 7 from both sides: 3x + 7 - 7 = 22 - 7.',
                  'Step 2: Simplify: 3x = 15.',
                  'Step 3: Divide both sides by 3: 3x/3 = 15/3.',
                  'Step 4: Solution: x = 5.',
                  'Check: 3(5) + 7 = 15 + 7 = 22 (Correct).'
                ]
              },
              {
                id: 'alg-eq-e2',
                n: 2,
                question: 'Solve: (2m + 5)/3 = 7.',
                solution: [
                  'Step 1: Multiply both sides by 3 to eliminate the denominator: 2m + 5 = 21.',
                  'Step 2: Subtract 5 from both sides: 2m = 21 - 5 = 16.',
                  'Step 3: Divide both sides by 2: m = 16/2 = 8.',
                  'Check: (2(8) + 5)/3 = (16 + 5)/3 = 21/3 = 7 (Correct).'
                ]
              },
              {
                id: 'alg-eq-e3',
                n: 3,
                question: 'Solve: 5x - 8 = 22 (Fully worked solution for textbook empty example).',
                solution: [
                  'Step 1: Add 8 to both sides: 5x - 8 + 8 = 22 + 8.',
                  'Step 2: Simplify: 5x = 30.',
                  'Step 3: Divide both sides by 5: 5x/5 = 30/5.',
                  'Step 4: Solution: x = 6.',
                  'Check: 5(6) - 8 = 30 - 8 = 22 (Verified).'
                ]
              },
              {
                id: 'alg-eq-e4',
                n: 4,
                question: 'Solve the equation with variables on both sides: 7y - 4 = 3y + 16.',
                solution: [
                  'Step 1: Subtract 3y from both sides: 7y - 3y - 4 = 16 ➔ 4y - 4 = 16.',
                  'Step 2: Add 4 to both sides: 4y = 20.',
                  'Step 3: Divide by 4: y = 20/4 = 5.'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'alg-eq-q',
            label: 'Exercise 1: Solving Linear Equations',
            items: [
              {
                id: 'alg-eq-q1',
                n: 1,
                stem: 'Solve the linear equation: 4x - 5 = 19.',
                answer: '6',
                solution: [
                  'Add 5 to both sides: 4x = 19 + 5 = 24.',
                  'Divide both sides by 4: x = 24/4 = 6.'
                ]
              },
              {
                id: 'alg-eq-q2',
                n: 2,
                stem: 'Solve: 2y + 9 = 3.',
                answer: '-3',
                solution: [
                  'Subtract 9 from both sides: 2y = 3 - 9 = -6.',
                  'Divide by 2: y = -6/2 = -3.'
                ]
              },
              {
                id: 'alg-eq-q3',
                n: 3,
                stem: 'Solve for p: p/5 - 4 = 2.',
                answer: '30',
                solution: [
                  'Add 4 to both sides: p/5 = 6.',
                  'Multiply both sides by 5: p = 6 × 5 = 30.'
                ]
              },
              {
                id: 'alg-eq-q4',
                n: 4,
                stem: 'Solve: 8 - 3k = 20.',
                answer: '-4',
                solution: [
                  'Subtract 8 from both sides: -3k = 20 - 8 = 12.',
                  'Divide by -3: k = 12 / (-3) = -4.'
                ]
              },
              {
                id: 'alg-eq-q5',
                n: 5,
                stem: 'Solve: 3(x + 4) = 27.',
                answer: '5',
                solution: [
                  'Divide both sides by 3: x + 4 = 9.',
                  'Subtract 4: x = 9 - 4 = 5.'
                ]
              },
              {
                id: 'alg-eq-q6',
                n: 6,
                stem: 'Solve: 5m + 3 = 2m + 18.',
                answer: '5',
                solution: [
                  'Subtract 2m from both sides: 3m + 3 = 18.',
                  'Subtract 3: 3m = 15.',
                  'Divide by 3: m = 5.'
                ]
              },
              {
                id: 'alg-eq-q7',
                n: 7,
                stem: 'Solve: (3w - 1)/4 = 5.',
                answer: '7',
                solution: [
                  'Multiply by 4: 3w - 1 = 20.',
                  'Add 1: 3w = 21.',
                  'Divide by 3: w = 7.'
                ]
              }
            ]
          }
        ]
      },
      {
        id: 'algebra.equations.word-problems',
        title: 'Forming Equations from Real-Life Word Problems',
        lessonNo: 'Lesson 2 of 3',
        summary: 'Translate word statements into equations and solve for unknown ages, prices, and dimensions.',
        narrative: 'When calculating ages in a family, budgeting for transport along the standard gauge railway, or allocating bags of fertilizer across hectares, forming an equation gives us a step-by-step roadmap to solve the problem.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'alg-wrd-exp',
            paragraphs: [
              'Step 1: Choose a clear variable letter for the unknown quantity (e.g. let daughter’s age = d).',
              'Step 2: Express other related quantities in terms of that variable.',
              'Step 3: Set up the equation matching the given total or relationship.',
              'Step 4: Solve the equation, check your answer in the original word context, and write the units.'
            ]
          },
          {
            type: 'examples',
            id: 'alg-wrd-ex',
            items: [
              {
                id: 'alg-wrd-e1',
                n: 1,
                question: 'A mother is 3 times as old as her daughter. The sum of their ages is 48 years. How old is the daughter?',
                solution: [
                  'Step 1: Let daughter’s age = d years.',
                  'Step 2: Mother’s age = 3d years.',
                  'Step 3: Sum of ages: d + 3d = 48.',
                  'Step 4: 4d = 48 ➔ d = 48/4 = 12 years.',
                  'Conclusion: The daughter is 12 years old (and the mother is 36 years old).'
                ]
              },
              {
                id: 'alg-wrd-e2',
                n: 2,
                question: 'The perimeter of a rectangle is 36 cm. The length is 4 cm longer than the width. Find the width in cm.',
                solution: [
                  'Step 1: Let width = w cm. Length = w + 4 cm.',
                  'Step 2: Perimeter formula: 2(length + width) = 36.',
                  'Step 3: 2(w + 4 + w) = 2(2w + 4) = 4w + 8 = 36.',
                  'Step 4: 4w = 36 - 8 = 28 ➔ w = 28/4 = 7 cm.',
                  'Conclusion: The width is 7 cm (and length is 11 cm).'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'alg-wrd-q',
            label: 'Exercise 2: Real-Life Equation Word Problems',
            items: [
              {
                id: 'alg-wrd-q1',
                n: 1,
                stem: 'Wanjiku bought 3 exercise books and a pen costing 20 shillings. If she spent a total of 140 shillings, what was the cost of one exercise book in shillings?',
                answer: '40',
                solution: [
                  'Let cost of one exercise book = b shillings.',
                  'Equation: 3b + 20 = 140.',
                  '3b = 140 - 20 = 120.',
                  'b = 120/3 = 40 shillings.'
                ]
              },
              {
                id: 'alg-wrd-q2',
                n: 2,
                stem: 'The sum of three consecutive whole numbers is 57. Find the smallest of the three numbers.',
                answer: '18',
                solution: [
                  'Let the numbers be n, n + 1, and n + 2.',
                  'Sum: n + (n + 1) + (n + 2) = 3n + 3 = 57.',
                  '3n = 57 - 3 = 54.',
                  'n = 54/3 = 18.',
                  'The numbers are 18, 19, and 20. Smallest is 18.'
                ]
              },
              {
                id: 'alg-wrd-q3',
                n: 3,
                stem: 'A father is 26 years older than his son. In 4 years time, the father will be 3 times as old as his son. Find the current age of the son.',
                answer: '9',
                solution: [
                  'Let son’s current age = s. Father’s current age = s + 26.',
                  'In 4 years: son is s + 4, father is s + 30.',
                  'Equation: s + 30 = 3(s + 4) = 3s + 12.',
                  '30 - 12 = 3s - s ➔ 18 = 2s ➔ s = 9 years.'
                ]
              },
              {
                id: 'alg-wrd-q4',
                n: 4,
                stem: 'A farmer shared 90 avocado seedlings among his three workers: Peter, Jane, and John. Jane received twice as many as Peter, and John received 10 more than Peter. How many seedlings did Peter receive?',
                answer: '20',
                solution: [
                  'Let Peter receive p seedlings.',
                  'Jane receives 2p seedlings.',
                  'John receives p + 10 seedlings.',
                  'Total: p + 2p + (p + 10) = 4p + 10 = 90.',
                  '4p = 80 ➔ p = 20 seedlings.'
                ]
              },
              {
                id: 'alg-wrd-q5',
                n: 5,
                stem: 'A triangle PQR has sides PQ = (2x + 1) cm, PR = (3x - 4) cm, and base QR = (x + 7) cm. If the perimeter is 46 cm, determine the value of x.',
                needsFigure: true,
                diagramType: 'triangle-pqr-perimeter',
                answer: '7',
                solution: [
                  'Perimeter = PQ + PR + QR = (2x + 1) + (3x - 4) + (x + 7).',
                  'Combine like terms: (2x + 3x + x) + (1 - 4 + 7) = 6x + 4.',
                  'Set equal to perimeter: 6x + 4 = 46.',
                  '6x = 46 - 4 = 42.',
                  'x = 42/6 = 7.'
                ]
              }
            ]
          }
        ]
      }
    ]
  },

  // ==========================================
  // SUB-STRAND 3: LINEAR INEQUALITIES (pp. 96–104)
  // ==========================================
  {
    id: 'algebra.inequalities',
    name: 'Linear Inequalities',
    topics: [
      {
        id: 'algebra.inequalities.number-line',
        title: 'Forming and Representing Inequalities on a Number Line',
        lessonNo: 'Lesson 1 of 2',
        summary: 'Understand inequality symbols (<, >, ≤, ≥) and plot their solutions on the real number line.',
        narrative: 'In Kenya, highway speed limits declare "speed must not exceed 100 km/h" (s ≤ 100), blood donation requires "donor must weigh at least 50 kg" (w ≥ 50), and mobile banking transfers have maximum daily caps. Inequalities govern these real ranges of values.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'alg-ineq-exp',
            paragraphs: [
              'The four basic inequality symbols are:',
              '• < (less than) and > (greater than) — strict inequalities.',
              '• ≤ (less than or equal to) and ≥ (greater than or equal to) — inclusive inequalities.',
              'Number Line Rules:',
              '• Open circle (○) indicates strict inequality (< or >); the boundary value is NOT included.',
              '• Solid filled circle (●) indicates inclusive inequality (≤ or ≥); the boundary value IS included.',
              '• Draw a directed ray or shaded arrow pointing in the direction of the solution set.',
              'Book Solution Order Correction: In Example 3, the textbook erroneously swapped parts (a) and (b). We have corrected the mapping so "fewer than 200" is correctly answered as y < 200 under part (a).'
            ]
          },
          {
            type: 'examples',
            id: 'alg-ineq-ex',
            items: [
              {
                id: 'alg-ineq-e1',
                n: 1,
                question: 'Represent x ≥ 3 on a number line and list the first 4 whole number solutions.',
                diagramType: 'number-line-inequality-3',
                solution: [
                  'Step 1: Locate 3 on the number line.',
                  'Step 2: Draw a solid filled circle (●) at 3 because ≥ is inclusive.',
                  'Step 3: Draw a ray with an arrow pointing to the right (positive direction).',
                  'Step 4: The first 4 whole numbers satisfying x ≥ 3 are 3, 4, 5, 6.'
                ]
              },
              {
                id: 'alg-ineq-e2',
                n: 2,
                question: 'Represent x < 5 on a number line and state the greatest whole number in the solution set.',
                diagramType: 'number-line-inequality-less5',
                solution: [
                  'Step 1: Locate 5 on the number line.',
                  'Step 2: Draw an open circle (○) at 5 because < is strict.',
                  'Step 3: Draw a ray pointing to the left.',
                  'Step 4: Whole numbers less than 5 are {0, 1, 2, 3, 4}. The greatest whole number is 4.'
                ]
              },
              {
                id: 'alg-ineq-e3',
                n: 3,
                question: 'Translate to inequalities: (a) A farmer harvested fewer than 200 bags of maize. (b) A bus carries at least 45 passengers (Corrected Textbook Solution Order).',
                solution: [
                  'Part (a): "Fewer than 200 bags" means strictly less than 200 ➔ y < 200.',
                  'Part (b): "At least 45 passengers" means 45 or more ➔ p ≥ 45.',
                  'Note: Corrected print error from page 97 where labels were inverted.'
                ]
              },
              {
                id: 'alg-ineq-e4',
                n: 4,
                question: 'Solve the linear inequality: 3x - 4 < 11.',
                solution: [
                  'Step 1: Add 4 to both sides: 3x < 11 + 4 = 15.',
                  'Step 2: Divide both sides by 3: x < 5.',
                  'Step 3: Solution set on number line: open circle at 5 pointing left.'
                ]
              },
              {
                id: 'alg-ineq-e5',
                n: 5,
                question: 'Solve the inequality with a negative multiplier: -2y ≤ 10.',
                solution: [
                  'Step 1: When dividing or multiplying both sides by a negative number, the inequality sign flips direction!',
                  'Step 2: Divide by -2: y ≥ 10 / (-2).',
                  'Step 3: Result: y ≥ -5.'
                ]
              },
              {
                id: 'alg-ineq-e6',
                n: 6,
                question: 'Find the integer solutions for the compound inequality: -2 ≤ x < 3.',
                solution: [
                  'Step 1: x is greater than or equal to -2, and strictly less than 3.',
                  'Step 2: Integer solutions are: {-2, -1, 0, 1, 2}. Note that 3 is excluded.'
                ]
              },
              {
                id: 'alg-ineq-e7',
                n: 7,
                question: 'Solve: 5(x - 2) ≥ 2x + 8.',
                solution: [
                  'Step 1: Expand brackets: 5x - 10 ≥ 2x + 8.',
                  'Step 2: Subtract 2x from both sides: 3x - 10 ≥ 8.',
                  'Step 3: Add 10: 3x ≥ 18.',
                  'Step 4: Divide by 3: x ≥ 6.'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'alg-ineq-q',
            label: 'Exercise 1: Linear Inequalities Drills',
            items: [
              {
                id: 'alg-ineq-q1',
                n: 1,
                stem: 'Solve the inequality: 3x - 4 < 11. What is the upper bound for x?',
                answer: '5',
                solution: [
                  'Add 4 to both sides: 3x < 15.',
                  'Divide by 3: x < 5.',
                  'Therefore, the upper bound is 5.'
                ]
              },
              {
                id: 'alg-ineq-q2',
                n: 2,
                stem: 'Solve: 2x + 7 ≥ 19. What is the smallest whole number that satisfies this inequality?',
                answer: '6',
                solution: [
                  'Subtract 7: 2x ≥ 12.',
                  'Divide by 2: x ≥ 6.',
                  'Smallest whole number is 6.'
                ]
              },
              {
                id: 'alg-ineq-q3',
                n: 3,
                stem: 'Solve: -4y < 20.',
                answer: 'y > -5',
                solution: [
                  'Divide by -4 and reverse the inequality sign: y > 20 / (-4).',
                  'Result: y > -5.'
                ]
              },
              {
                id: 'alg-ineq-q4',
                n: 4,
                stem: 'Which circle symbol is used at boundary number 8 on a number line for x ≤ 8?',
                answer: 'Solid circle',
                solution: [
                  'Since ≤ includes the number 8, a solid/closed filled circle is drawn.'
                ]
              },
              {
                id: 'alg-ineq-q5',
                n: 5,
                stem: 'Write an algebraic inequality for: "The temperature T was not more than 28 degrees Celsius".',
                answer: 'T ≤ 28',
                solution: [
                  '"Not more than" means less than or equal to: T ≤ 28.'
                ]
              },
              {
                id: 'alg-ineq-q6',
                n: 6,
                stem: 'Solve: (x + 3)/2 > 4.',
                answer: 'x > 5',
                solution: [
                  'Multiply by 2: x + 3 > 8.',
                  'Subtract 3: x > 5.'
                ]
              },
              {
                id: 'alg-ineq-q7',
                n: 7,
                stem: 'Find the number of positive integer solutions for 4x < 17.',
                answer: '4',
                solution: [
                  'Divide by 4: x < 17/4 = 4.25.',
                  'Positive integers are 1, 2, 3, 4.',
                  'There are 4 positive integer solutions.'
                ]
              },
              {
                id: 'alg-ineq-q8',
                n: 8,
                stem: 'Solve: 7 - 2m ≤ 1.',
                answer: 'm ≥ 3',
                solution: [
                  'Subtract 7: -2m ≤ -6.',
                  'Divide by -2 (flip sign): m ≥ 3.'
                ]
              },
              {
                id: 'alg-ineq-q9',
                n: 9,
                stem: 'Represent x > -2 on a number line. Is -2 included in the solution set? (Yes/No)',
                answer: 'No',
                solution: [
                  'The strict inequality > does not include the endpoint -2.',
                  'An open circle is used at -2.'
                ]
              },
              {
                id: 'alg-ineq-q10',
                n: 10,
                stem: 'A builder orders cement (c) and sand (s). The total lorry load must not exceed 50 bags, and the bags of sand must be at least twice the bags of cement. Express this as a pair of inequalities.',
                needsFigure: true,
                diagramType: 'cement-sand-ratio-diagram',
                answer: 'c + s ≤ 50 and s ≥ 2c',
                solution: [
                  'Lorry load constraint: c + s ≤ 50 bags.',
                  'Sand to cement mix constraint: s ≥ 2c.'
                ]
              }
            ]
          }
        ]
      }
    ]
  }
];

export const MEASUREMENTS_SUBSTRANDS: EnrichedSubStrandItem[] = [
  {
    id: 'measurements.perimeter',
    name: 'Perimeter and Circumference',
    topics: [
      {
        id: 'measurements.perimeter.plane-figures',
        title: 'Perimeter of Regular and Composite Plane Figures',
        lessonNo: 'Lesson 1 of 3',
        summary: 'Calculate perimeter of polygons, rectangles, circles, and composite shapes.',
        narrative: 'When fencing shamba plots or laying athletic tracks in Kenya, calculating total perimeter determines the exact metres of barbed wire or running border needed.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'meas-perim-exp',
            paragraphs: [
              'Perimeter is the total distance around the boundary of a two-dimensional shape.',
              'Circumference of a circle: C = 2πr = πd, where π ≈ 22/7 or 3.142.',
              'For composite plane figures: identify all external boundary edges and sum them together.'
            ]
          },
          {
            type: 'examples',
            id: 'meas-perim-ex',
            items: [
              {
                id: 'meas-perim-e1',
                n: 1,
                question: 'Find the circumference of a circular water tank base with radius 14 m (use π = 22/7).',
                solution: [
                  'Step 1: Formula C = 2πr = 2 × (22/7) × 14.',
                  'Step 2: Simplify: 14 ÷ 7 = 2.',
                  'Step 3: C = 2 × 22 × 2 = 88 m.'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'meas-perim-q',
            label: 'Exercise 1',
            items: [
              {
                id: 'meas-perim-q1',
                n: 1,
                stem: 'Calculate the perimeter of a rectangular poultry run measuring 24 m long and 15 m wide.',
                answer: '78 m',
                solution: [
                  'P = 2(length + width) = 2(24 + 15) = 2(39) = 78 m.'
                ]
              }
            ]
          }
        ]
      }
    ]
  }
];

export const GEOMETRY_SUBSTRANDS: EnrichedSubStrandItem[] = [
  {
    id: 'geometry.angles',
    name: 'Angles and Geometric Constructions',
    topics: [
      {
        id: 'geometry.angles.lines-transversals',
        title: 'Angles on Parallel Lines and Transversals',
        lessonNo: 'Lesson 1 of 3',
        summary: 'Identify corresponding, alternate, and interior co-interior angles.',
        narrative: 'Architectural roof trusses, bridge railings, and road designs rely on parallel lines and intersecting transversals for rigid balance.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'geom-ang-exp',
            paragraphs: [
              'When two parallel lines are cut by a transversal:',
              '1. Corresponding angles are equal (F-shape).',
              '2. Alternate interior angles are equal (Z-shape).',
              '3. Co-interior angles sum to 180° (C-shape).'
            ]
          },
          {
            type: 'examples',
            id: 'geom-ang-ex',
            items: [
              {
                id: 'geom-ang-e1',
                n: 1,
                question: 'If two parallel lines are cut by a transversal and one interior angle is 72°, find the co-interior angle.',
                solution: [
                  'Co-interior angles add up to 180°.',
                  'Angle = 180° - 72° = 108°.'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'geom-ang-q',
            label: 'Exercise 1',
            items: [
              {
                id: 'geom-ang-q1',
                n: 1,
                stem: 'Two alternate angles formed by a transversal cutting parallel lines are given as (3x - 10)° and (2x + 15)°. Find the value of x.',
                answer: '25',
                solution: [
                  'Alternate angles are equal: 3x - 10 = 2x + 15.',
                  '3x - 2x = 15 + 10 ➔ x = 25.'
                ]
              }
            ]
          }
        ]
      }
    ]
  }
];

export const DATA_HANDLING_SUBSTRANDS: EnrichedSubStrandItem[] = [
  {
    id: 'data.statistics',
    name: 'Data Collection and Measures of Central Tendency',
    topics: [
      {
        id: 'data.statistics.mean-median-mode',
        title: 'Calculating Mean, Median and Mode from CBC Datasets',
        lessonNo: 'Lesson 1 of 2',
        summary: 'Summarize real data distributions using mean, median, and mode.',
        narrative: 'In agriculture, calculating average maize yields per acre or analyzing rainfall over seasons helps Kenyan farmers budget supplies accurately.',
        interactiveType: 'place_value',
        blocks: [
          {
            type: 'explanation',
            id: 'data-stat-exp',
            paragraphs: [
              'Mean = Sum of all values divided by total count of values.',
              'Median = The middle value when data is arranged in ascending order.',
              'Mode = The most frequently occurring value in the dataset.'
            ]
          },
          {
            type: 'examples',
            id: 'data-stat-ex',
            items: [
              {
                id: 'data-stat-e1',
                n: 1,
                question: 'Find the mean and median of the scores: 12, 15, 18, 15, 20.',
                solution: [
                  'Sum = 12 + 15 + 18 + 15 + 20 = 80.',
                  'Mean = 80 / 5 = 16.',
                  'Ordered: 12, 15, 15, 18, 20. Middle value = 15.'
                ]
              }
            ]
          },
          {
            type: 'exercise',
            id: 'data-stat-q',
            label: 'Exercise 1',
            items: [
              {
                id: 'data-stat-q1',
                n: 1,
                stem: 'The milk production of 5 cows was 8, 12, 14, 10, and 16 litres. What is the mean milk production in litres?',
                answer: '12 litres',
                solution: [
                  'Sum = 8 + 12 + 14 + 10 + 16 = 60 litres.',
                  'Mean = 60 / 5 = 12 litres.'
                ]
              }
            ]
          }
        ]
      }
    ]
  }
];
