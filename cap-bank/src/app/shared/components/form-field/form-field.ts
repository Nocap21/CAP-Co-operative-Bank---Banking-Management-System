import { Component, input } from '@angular/core';

@Component({
  selector: 'app-form-field',
  templateUrl: './form-field.html',
  styleUrl: './form-field.css',
})
export class FormField {
  label = input.required<string>();
  error = input<string | null>(null);
  hint = input<string>('');
  required = input(false);
}
