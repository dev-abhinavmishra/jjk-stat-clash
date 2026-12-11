import { describe, expect, it } from 'vitest';
import {
  getDraftSummary,
  validateDraftWithFeedback,
  validateNoDuplicateSelections,
} from '../src/utils/validation';

describe('draft validation', () => {
  it('only reports duplicate selections when different players hold the same entity', () => {
    const draft = { strength: 'gojo', speed: 'gojo' };
    expect(validateNoDuplicateSelections([draft]).isValid).toBe(true);
    expect(
      validateDraftWithFeedback([draft]).errors.some((e) => e.type === 'duplicate_selection')
    ).toBe(false);
    expect(validateNoDuplicateSelections([draft, { strength: 'gojo' }]).isValid).toBe(false);
  });

  it('includes empty players in the incomplete summary', () => {
    expect(getDraftSummary([{}]).incompletePlayers).toEqual([0]);
  });
});
