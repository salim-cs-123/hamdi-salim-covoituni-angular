import { FormControl, FormGroup } from '@angular/forms';
import { futureDate, originNotEqualDestination, passwordsMatch, phoneNumber, trimmedLength } from './validators';

describe('validators', () => {
  it('futureDate rejects a departure less than 60 minutes away', () => {
    const soon = new Date(Date.now() + 30 * 60_000).toISOString();
    expect(futureDate(60)(new FormControl(soon))).toEqual({ futureDate: { minMinutes: 60 } });
  });

  it('futureDate accepts a departure more than 60 minutes away', () => {
    const later = new Date(Date.now() + 3 * 3600_000).toISOString();
    expect(futureDate(60)(new FormControl(later))).toBeNull();
  });

  it('originNotEqualDestination flags identical places (case-insensitive)', () => {
    const group = new FormGroup({ origin: new FormControl('Tunis '), destination: new FormControl('tunis') });
    expect(originNotEqualDestination(group)).toEqual({ sameOriginDestination: true });
    group.get('destination')!.setValue('Sfax');
    expect(originNotEqualDestination(group)).toBeNull();
  });

  it('phoneNumber requires exactly 8 digits', () => {
    expect(phoneNumber(new FormControl('20123456'))).toBeNull();
    expect(phoneNumber(new FormControl('1234'))).toEqual({ phoneNumber: true });
  });

  it('passwordsMatch compares password and confirm', () => {
    const ok = new FormGroup({ password: new FormControl('a'), confirm: new FormControl('a') });
    const ko = new FormGroup({ password: new FormControl('a'), confirm: new FormControl('b') });
    expect(passwordsMatch(ok)).toBeNull();
    expect(passwordsMatch(ko)).toEqual({ passwordsMismatch: true });
  });

  it('trimmedLength enforces the name length after trimming', () => {
    const validate = trimmedLength(2, 50);
    expect(validate(new FormControl('  '))).toEqual({ required: true });
    expect(validate(new FormControl(' a '))).toEqual({ minlength: { requiredLength: 2, actualLength: 1 } });
    expect(validate(new FormControl(' Al '))).toBeNull();
  });
});
