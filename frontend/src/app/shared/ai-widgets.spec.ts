import { chunkWords, kvBytesPerToken, softmax, topP, wilson } from './ai-widgets';

describe('AI lesson widgets', () => {
  it('sharpens at a low temperature and always sums to 1', () => {
    const cold = softmax([2, 1, 0], 0.2), warm = softmax([2, 1, 0], 2);
    expect(cold[0]).toBeGreaterThan(warm[0]);
    expect(warm.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });

  it('keeps the smallest set of tokens that reaches top-p', () => {
    const rounded = (p: number) => topP([0.5, 0.3, 0.2], p).map(x => +x.toFixed(6));
    expect(rounded(0.8)).toEqual([0.625, 0.375, 0]);
    expect(rounded(0.1)).toEqual([1, 0, 0]);
    expect(topP([0.5, 0.3, 0.2], 1).filter(p => p > 0).length).toBe(3);
  });

  it('matches the interval quoted in the lesson: 80 of 100 is 71 to 87%', () => {
    expect(wilson(0.8, 100).map(x => Math.round(x * 100))).toEqual([71, 87]);
  });

  it('matches the KV cache quoted in the lesson: 320 KiB a token for Llama 3 70B', () => {
    expect(kvBytesPerToken(80, 8, 128, 2) / 1024).toBe(320);
  });

  it('covers every word once the overlap is removed, and stops at the end', () => {
    const words = 'a b c d e f g h i j'.split(' ');
    expect(chunkWords(words, 4, 1)).toEqual([{ from: 0, to: 4 }, { from: 3, to: 7 }, { from: 6, to: 10 }]);
    expect(chunkWords(words, 20, 5)).toEqual([{ from: 0, to: 10 }]);
  });
});
