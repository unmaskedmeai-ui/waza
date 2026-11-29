import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../curriculum/sources');
const files = [
  ['waza_g7_strand1_numbers.json', 'numbers', 'Numbers'],
  ['waza_g7_strand2_algebra.json', 'algebra', 'Algebra'],
  ['waza_g7_strand3_measurement.json', 'measurement', 'Measurement'],
  ['waza_g7_strand4_geometry.json', 'geometry', 'Geometry'],
] as const;

async function load(name: string) {
  return JSON.parse(await readFile(path.join(sourceDir, name), 'utf8'));
}

test('all four Grade 7 mathematics source files are valid and uniquely identified', async () => {
  const loaded = await Promise.all(files.map(([file]) => load(file)));
  assert.equal(new Set(loaded.map((source) => source.strand.id)).size, 4);
  for (let i = 0; i < files.length; i++) {
    const [, expectedId, expectedTitle] = files[i];
    assert.equal(loaded[i].strand.id, expectedId);
    assert.equal(loaded[i].strand.title, expectedTitle);
    assert.ok(Array.isArray(loaded[i].strand.topics));
    assert.ok(loaded[i].strand.topics.length > 0);
  }
});

test('detailed strands preserve their concepts, source blocks and review metadata', async () => {
  for (const filename of [files[0][0], files[2][0], files[3][0]]) {
    const source = await load(filename);
    const concepts = source.strand.topics.flatMap((topic: any) => topic.concepts ?? []);
    assert.ok(concepts.length > 0, `${filename} must contain concepts`);
    assert.ok(concepts.some((concept: any) => (concept.blocks ?? []).some((block: any) => block.type === 'examples')));
    assert.ok(concepts.some((concept: any) => (concept.blocks ?? []).some((block: any) => ['practice', 'exercise'].includes(block.type))));
    assert.ok(source.meta.status?.includes('review') || source.meta.notes?.some((note: string) => note.toLowerCase().includes('verify')));
  }
});

test('all four detailed strands have no unresolved review items or missing required visuals', async () => {
  for (const [filename] of files) {
    const source = await load(filename);
    const items = source.strand.topics.flatMap((topic: any) => [
      ...(topic.concepts ?? []).flatMap((concept: any) => (concept.blocks ?? []).flatMap((block: any) => block.items ?? [])),
      ...(topic.assessments ?? []).flatMap((assessment: any) => assessment.items ?? []),
    ]);
    assert.ok(items.length > 0, `${filename} must include curriculum items`);
    const unresolved = items.filter((item: any) => {
      const hasVisual = [
        ...(item.figures ?? []),
        ...(item.solution_figures ?? []),
        ...(item.tables ?? []),
        ...(item.question_tables ?? []),
        ...(item.parts ?? []).flatMap((part: any) => [...(part.figures ?? []), ...(part.tables ?? [])]),
      ].length > 0;
      return item.needs_review === true ||
        item.review_status === 'needs_source_clarification' ||
        (item.needs_figure === true && !hasVisual);
    });
    assert.deepEqual(unresolved.map((item: any) => item.id), [], `${filename} must have no unresolved or visually incomplete records`);
    assert.equal(Number(source.meta.review_summary?.records_needing_source_clarification ?? 0), 0);
    assert.equal(source.meta.review_summary?.approved, true, `${filename} must be approved after review`);
    assert.equal(source.meta.review_summary?.published, true, `${filename} must be published after review`);
  }
});

test('Algebra source preserves detailed textbook content and nested review statistics', async () => {
  const source = await load(files[1][0]);
  const concepts = source.strand.topics.flatMap((topic: any) => topic.concepts ?? []);
  assert.ok(concepts.length > 0, 'Algebra topics must retain the source concepts');
  assert.ok(concepts.some((concept: any) => (concept.blocks ?? []).some((block: any) => block.type === 'examples')));
  assert.ok(concepts.some((concept: any) => (concept.blocks ?? []).some((block: any) => block.type === 'exercise')));
  assert.equal(Number(source.meta.stats.examples), 13);
  assert.equal(Number(source.meta.stats.exercise_items), 73);
  assert.equal(Number(source.meta.stats.assessment_items), 43);
});

test('figure descriptions are preserved for diagram generation', async () => {
  const geometry = await load(files[3][0]);
  const specs = geometry.strand.topics.flatMap((topic: any) =>
    (topic.concepts ?? []).flatMap((concept: any) => [
      ...(concept.blocks ?? []).flatMap((block: any) => [
        ...(block.figures ?? []),
        ...(block.items ?? []).flatMap((item: any) => [...(item.figures ?? []), ...(item.solution_figures ?? [])]),
      ]),
      ...(concept.figures ?? []),
    ]),
  );
  assert.ok(specs.length > 0);
  assert.ok(specs.every((figure: any) => typeof figure.spec === 'string' && figure.spec.trim().length > 0));
});

test('detailed questions retain their source block and nested figure data', async () => {
  const geometry = await load(files[3][0]);
  const blockTypes = new Set<string>();
  let nestedPartFigures = 0;
  for (const topic of geometry.strand.topics) {
    for (const concept of topic.concepts ?? []) {
      for (const block of concept.blocks ?? []) {
        blockTypes.add(block.type);
        for (const item of block.items ?? []) {
          for (const part of item.parts ?? []) nestedPartFigures += (part.figures ?? []).length;
        }
      }
    }
  }
  assert.ok(blockTypes.has('exercise'));
  assert.ok(nestedPartFigures > 0, 'geometry sub-parts with diagrams must be available to the learner UI');
});

test('detailed source files record completed review with no unresolved answer keys', async () => {
  for (const [filename] of files) {
    const source = await load(filename);
    assert.equal(source.meta.review_summary?.approved, true, `${filename} must record the completed review`);
    assert.equal(Number(source.meta.review_summary?.records_needing_source_clarification ?? 0), 0);
    assert.equal(Number(source.meta.review_summary?.records_with_empty_answer ?? 0), 0);
    assert.ok(source.meta.notes?.some((note: string) => note.toLowerCase().includes('answer')));
  }
});
