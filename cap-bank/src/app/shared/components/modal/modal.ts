import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  templateUrl: './modal.html',
  styleUrl: './modal.css',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class Modal {
  open = input(false);
  title = input('');
  wide = input(false);
  closed = output<void>();
}
