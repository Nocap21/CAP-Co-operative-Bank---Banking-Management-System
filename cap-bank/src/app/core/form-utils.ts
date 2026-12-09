import { AbstractControl } from '@angular/forms';

/** Returns an error message once a control has been touched/edited, else null. */
export function fieldError(c: AbstractControl | null, messages: Record<string, string> = {}): string | null {
  if (!c || !c.invalid || !(c.touched || c.dirty)) return null;
  const errors = c.errors ?? {};
  const key = Object.keys(errors)[0];
  if (messages[key]) return messages[key];
  switch (key) {
    case 'required': return 'This field is required.';
    case 'email': return 'Enter a valid email address.';
    case 'min': return `Minimum value is ${errors['min'].min}.`;
    case 'max': return `Maximum value is ${errors['max'].max}.`;
    case 'minlength': return `Enter at least ${errors['minlength'].requiredLength} characters.`;
    case 'pattern': return 'Invalid format.';
    default: return 'Invalid value.';
  }
}
