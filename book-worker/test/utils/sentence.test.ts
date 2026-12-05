import { describe, expect, it } from 'vitest';
import { createSentenceWrapper, splitSentences } from '../../src/utils/sentence';

describe('splitSentences', () => {
  it('keeps configured Rust macro names inside prose sentences', () => {
    expect(splitSentences('Use println! to print and vec! to build a vector. Try std::dbg!. Done! Try not_println! Continue.')).toEqual([
      'Use println! to print and vec! to build a vector.',
      'Try std::dbg!.',
      'Done!',
      'Try not_println!',
      'Continue.',
    ]);
  });

  it('splits after lowercase variables while preserving initials and abbreviations', () => {
    expect(splitSentences('All elements are in b. All are contained by a. Set b is disjoint. Ask DR. J. Smith for examples, e.g. sets.')).toEqual([
      'All elements are in b.',
      'All are contained by a.',
      'Set b is disjoint.',
      'Ask DR. J. Smith for examples, e.g. sets.',
    ]);
  });

  it('splits English sentences while keeping decimal points, URLs and abbreviations intact', () => {
    expect(splitSentences('Dr. Smith paid 3.14. She visited example.com. “It worked.” She smiled.')).toEqual([
      'Dr. Smith paid 3.14.',
      'She visited example.com.',
      '“It worked.”',
      'She smiled.',
    ]);
  });

  it('keeps inequality operators inside sentences and splits ordinary exclamations', () => {
    expect(splitSentences('Check a!=b and count !== limit. Ready?! Continue!')).toEqual([
      'Check a!=b and count !== limit.',
      'Ready?!',
      'Continue!',
    ]);
  });

  it.each(['user?.name', 'items?.[0]', 'fn?.()', 'user!.name', 'items![0]', 'value ??= fallback'])(
    'keeps %s inside an English sentence',
    expression => {
      expect(splitSentences(`Use ${expression}. Really?? Yes! [Next step.] Continue.`)).toEqual([
        `Use ${expression}.`,
        'Really??',
        'Yes!',
        '[Next step.]',
        'Continue.',
      ]);
    },
  );
});

describe('createSentenceWrapper', () => {
  it('preserves the space between English sentences', () => {
    const sentenceWrapper = createSentenceWrapper();
    expect(sentenceWrapper('It was late. We went home.')).toBe(
      '<span class="sentence" id="s-1">It was late.</span> <span class="sentence" id="s-2">We went home.</span>'
    );
  });

  it('uses splitSentences and keeps sentence ids continuous across calls', () => {
    const sentenceWrapper = createSentenceWrapper();

    expect(sentenceWrapper('第一句。第二句。')).toBe(
      '<span class="sentence" id="s-1">第一句。</span><span class="sentence" id="s-2">第二句。</span>'
    );
    expect(sentenceWrapper('第三句。')).toBe(
      '<span class="sentence" id="s-3">第三句。</span>'
    );
  });
});
