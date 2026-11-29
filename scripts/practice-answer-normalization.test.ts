import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceAnswerMatches } from '../src/curriculum/practiceAnswer.ts';

test('accepts whole numbers with or without thousands separators', () => {
  assert.equal(practiceAnswerMatches('3,345,500', '3345500'), true);
  assert.equal(practiceAnswerMatches('3345500', '3,345,500'), true);
});

test('preserves decimal points between digits', () => {
  assert.equal(practiceAnswerMatches('3.5', '3.5'), true);
  assert.equal(practiceAnswerMatches('3.5', '35'), false);
  assert.equal(practiceAnswerMatches('35', '3.5'), false);
});

test('ignores case, hyphenation, and a redundant place/position suffix', () => {
  assert.equal(practiceAnswerMatches('Ten-thousands place', 'ten thousands'), true);
  assert.equal(practiceAnswerMatches('HUNDREDS place', 'hundreds position'), true);
});

test('normalizes harmless punctuation and spacing without changing digits', () => {
  assert.equal(practiceAnswerMatches('The perimeter is 24 cm.', 'the perimeter is 24 cm'), true);
  assert.equal(practiceAnswerMatches('12.5 cm', '125 cm'), false);
});

test('does not accept empty answers', () => {
  assert.equal(practiceAnswerMatches('', ''), false);
  assert.equal(practiceAnswerMatches('12', '  '), false);
});

test('accepts common equivalent place-value wording and a small typo in a long word', () => {
  assert.equal(practiceAnswerMatches('ten thousands place', 'ten thousand'), true);
  assert.equal(practiceAnswerMatches('thousand', 'thousend'), true);
});

test('accepts equivalent decimal formatting inside a text answer', () => {
  assert.equal(practiceAnswerMatches('The length is 12.50 cm.', 'the length is 12.5 cm'), true);
  assert.equal(practiceAnswerMatches('The length is 12.5 cm.', 'the length is 125 cm'), false);
});

test('accepts the place name when the answer key appends a semicolon explanation', () => {
  assert.equal(
    practiceAnswerMatches('Ten-millions place; its place value is 10,000,000.', 'ten million'),
    true,
  );
});

test('accepts the required answer without explanatory text in the answer key', () => {
  assert.equal(
    practiceAnswerMatches('Ten-thousands place (the digit 7 has place value 10,000).', 'ten thousands'),
    true,
  );
  assert.equal(
    practiceAnswerMatches('3,345,500 (three million three hundred forty-five thousand five hundred).', '3345500'),
    true,
  );
});
