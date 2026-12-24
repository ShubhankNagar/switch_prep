import { sprintDaysOn } from './track.service';
import { isAiTrackItem, sectionOfKey } from './catalog.service';

describe('AI sprint calendar', () => {
  it('gives one sprint day a day at the normal pace', () => {
    expect(sprintDaysOn('2027-01-04', '2027-01-04', 1)).toEqual([1]);
    expect(sprintDaysOn('2027-02-28', '2027-01-04', 1)).toEqual([56]);
    expect(sprintDaysOn('2027-03-01', '2027-01-04', 1)).toEqual([]);
    expect(sprintDaysOn('2027-01-03', '2027-01-04', 1)).toEqual([]);
  });

  it('gives two a day at the fast pace and ends after four weeks', () => {
    expect(sprintDaysOn('2027-01-05', '2027-01-04', 2)).toEqual([3, 4]);
    expect(sprintDaysOn('2027-01-31', '2027-01-04', 2)).toEqual([55, 56]);
    expect(sprintDaysOn('2027-02-01', '2027-01-04', 2)).toEqual([]);
  });

  it('is not thrown off by a clock change', () => {
    expect(sprintDaysOn('2027-03-30', '2027-03-26', 1)).toEqual([5]);
  });
});

describe('progress keys', () => {
  it('finds the section an item is saved under', () => {
    expect(sectionOfKey('aiplan:d1:gate')).toBe('aiplan');
    expect(sectionOfKey('ai:s1-llm')).toBe('ai');
    expect(sectionOfKey('lab:chunker')).toBe('labs');
    expect(sectionOfKey('qa:aiq-001')).toBe('core');
  });

  it('separates AI track items from the rest of the site', () => {
    expect(['lab:chunker', 'ai:s1-llm', 'qa:aiq-001', 'round:ai-depth', 'trap:trap-ai-engineering-agent-by-default'].every(isAiTrackItem)).toBeTrue();
    expect(['ai:m01-l1-syntax', 'qa:aie-001', 'round:system-design-senior', 'dsa:two-sum'].some(isAiTrackItem)).toBeFalse();
  });
});
