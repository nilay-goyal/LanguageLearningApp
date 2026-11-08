import { describe, expect, it } from 'vitest';
import { joinNames, mainService, resumeUrl, serviceOfAddress } from './services';

describe('services', () => {
  it('knows which service a saved resume place belongs to', () => {
    expect(serviceOfAddress('/watch/123')).toBe('netflix');
    expect(serviceOfAddress('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('youtube');
    expect(serviceOfAddress('https://www.primevideo.com/detail/0NNBEHQIY647BEZW63WFQXJA7V')).toBe('prime');
    expect(serviceOfAddress('https://www.crave.ca/en/play/show/ep-s1e2-3442022')).toBe('crave');
    expect(serviceOfAddress(null)).toBeNull();
    expect(serviceOfAddress('nonsense')).toBeNull();
  });

  it('opens Netflix paths on Netflix and anything else as it is', () => {
    expect(resumeUrl('/watch/123')).toBe('https://www.netflix.com/watch/123');
    expect(resumeUrl('https://www.crave.ca/en/play/a/b-1234')).toBe('https://www.crave.ca/en/play/a/b-1234');
  });

  it('names the service they were last on, else the first they picked, else Netflix', () => {
    expect(mainService('https://www.crave.ca/en/play/a/b-1234', ['netflix'])).toBe('crave');
    expect(mainService(null, ['prime', 'netflix'])).toBe('prime');
    expect(mainService(null, [])).toBe('netflix');
    expect(mainService(null, undefined)).toBe('netflix');
  });

  it('lists names the way the design phrases them', () => {
    expect(joinNames(['netflix'])).toBe('Netflix');
    expect(joinNames(['netflix', 'prime'])).toBe('Netflix or Prime Video');
    expect(joinNames(['netflix', 'prime', 'crave'])).toBe('Netflix, Prime Video or Crave');
    expect(joinNames([])).toBe('Netflix');
  });
});
