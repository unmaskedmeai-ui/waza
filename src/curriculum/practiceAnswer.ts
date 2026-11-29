/**
 * Compares learner-entered practice answers without discarding mathematical
 * punctuation. Formatting differences are ignored, but decimal points remain
 * significant (for example, 3.5 must never match 35).
 */
export function practiceAnswerMatches(expectedAnswer: string, submittedAnswer: string): boolean {
  const rawExpected = String(expectedAnswer ?? '').trim();
  const submitted = String(submittedAnswer ?? '').trim();
  if (!rawExpected || !submitted) return false;

  // Source answer keys sometimes append an explanation in parentheses, e.g.
  // “Ten-thousands place (the digit 7 has place value 10,000).”. That
  // explanation is feedback for learners, not part of the required response.
  const expected = rawExpected
    .replace(/\s*\([^)]*\)/g, ' ')
    // Keep the core answer, not a semicolon-appended explanatory sentence.
    // For example, “Ten-millions place; its place value is 10,000,000.”
    // requires the place as the response, while the explanation is feedback.
    .replace(/\s*;\s*(?:its|the digit|the value|which means|meaning)\b.*$/iu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!expected) return false;

  const parseNumber = (value: string): number | null => {
    // Commas are accepted only as conventional thousands separators. A period
    // between digits is always a decimal point and is never removed.
    const numeric = /^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/;
    if (!numeric.test(value)) return null;
    const parsed = Number(value.replace(/,/g, ''));
    return Number.isFinite(parsed) ? parsed : null;
  };

  const expectedNumber = parseNumber(expected);
  const submittedNumber = parseNumber(submitted);
  if (expectedNumber !== null && submittedNumber !== null) {
    return expectedNumber === submittedNumber;
  }

  const normalizeText = (value: string) => value
    .normalize('NFKC')
    .toLocaleLowerCase()
    // Thousands separators are formatting, not mathematical operators.
    .replace(/(?<=\d),(?=\d)/g, '')
    // Hyphens and ordinary punctuation separate words; decimal points between
    // digits are preserved.
    .replace(/[^\p{L}\p{N}.]+/gu, ' ')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    // Common equivalent place-value wording and British/American spellings.
    .replace(/\b(thousands?|hundreds?|millions?|billions?)\b/gu, (word) => ({
      thousand: 'thousand', thousands: 'thousand',
      hundred: 'hundred', hundreds: 'hundred',
      million: 'million', millions: 'million',
      billion: 'billion', billions: 'billion',
    }[word] || word))
    .replace(/\b(tens|ones)\b/gu, (word) => word === 'tens' ? 'ten' : 'one')
    .replace(/\b(metres?|centimetres?|kilometres?|millimetres?|litres?)\b/gu, (word) => word
      .replace(/metres?$/, (part) => part.replace('metre', 'meter'))
      .replace(/litres?$/, (part) => part.replace('litre', 'liter')))
    // “Ten-thousands place” and “ten thousands” express the same place value.
    .replace(/\b(place|position)\b$/u, '')
    .trim()
    .replace(/\s+/g, ' ');

  const expectedText = normalizeText(expected);
  const submittedText = normalizeText(submitted);
  if (expectedText === submittedText) return true;

  // Permit one likely typing error in a longer word, but keep short words and
  // all numeric tokens exact so similar-looking answers cannot change a value.
  const editDistanceAtMostOne = (left: string, right: string): boolean => {
    if (left === right) return true;
    if (Math.abs(left.length - right.length) > 1 || Math.min(left.length, right.length) < 7) return false;
    let i = 0;
    let j = 0;
    let edits = 0;
    while (i < left.length && j < right.length) {
      if (left[i] === right[j]) { i++; j++; continue; }
      edits++;
      if (edits > 1) return false;
      if (left.length > right.length) i++;
      else if (right.length > left.length) j++;
      else { i++; j++; }
    }
    if (i < left.length || j < right.length) edits++;
    return edits <= 1;
  };
  const expectedTokens = expectedText.split(' ');
  const submittedTokens = submittedText.split(' ');
  return expectedTokens.length === submittedTokens.length
    && expectedTokens.every((token, index) => {
      const answerToken = submittedTokens[index];
      if (/\d/.test(token) || /\d/.test(answerToken)) {
        if (!/\d/.test(token) || !/\d/.test(answerToken)) return false;
        const expectedNumericToken = parseNumber(token);
        const submittedNumericToken = parseNumber(answerToken);
        return expectedNumericToken !== null && submittedNumericToken !== null
          ? expectedNumericToken === submittedNumericToken
          : token === answerToken;
      }
      return editDistanceAtMostOne(token, answerToken);
    });
}
