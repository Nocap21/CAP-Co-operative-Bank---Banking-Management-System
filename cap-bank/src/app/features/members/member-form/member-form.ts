import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { fieldError } from '../../../core/form-utils';
import { Gender, IdType } from '../../../core/models';
import { BankingService } from '../../../core/services/banking.service';
import { MemberService } from '../../../core/services/member.service';
import { ToastService } from '../../../core/services/toast.service';
import { dateInputValue } from '../../../core/utils';
import { FormField } from '../../../shared/components/form-field/form-field';
import { PageHeader } from '../../../shared/components/page-header/page-header';

function adult(c: AbstractControl): ValidationErrors | null {
  if (!c.value) return null;
  const limit = new Date();
  limit.setFullYear(limit.getFullYear() - 18);
  return new Date(c.value) > limit ? { adult: true } : null;
}

function idNumberFor(c: AbstractControl): ValidationErrors | null {
  const type = c.parent?.get('idType')?.value as IdType | undefined;
  const v = String(c.value ?? '').trim();
  if (!v) return { required: true };
  if (type === 'Aadhaar' && !/^\d{12}$/.test(v)) return { idFormat: 'Aadhaar must be 12 digits.' };
  if (type === 'PAN' && !/^[A-Z]{5}\d{4}[A-Z]$/.test(v)) return { idFormat: 'PAN format: ABCDE1234F (capital letters).' };
  if ((type === 'Voter ID' || type === 'Driving Licence') && v.length < 6) return { idFormat: 'Enter a valid ID number.' };
  return null;
}

@Component({
  selector: 'app-member-form',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, FormField],
  templateUrl: './member-form.html',
  styleUrl: './member-form.css',
})
export class MemberForm implements OnInit {
  private fb = inject(FormBuilder);
  private banking = inject(BankingService);
  private members = inject(MemberService);
  private router = inject(Router);
  private toast = inject(ToastService);

  /** Route param; present when editing. */
  id = input<string>();
  isEdit = computed(() => !!this.id());
  error = signal('');
  protected err = fieldError;
  protected maxDob = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return dateInputValue(d);
  })();
  genders: Gender[] = ['Male', 'Female', 'Other'];
  idTypes: IdType[] = ['Aadhaar', 'PAN', 'Voter ID', 'Driving Licence'];

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    dob: ['', [Validators.required, adult]],
    gender: ['Male' as Gender, Validators.required],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    email: ['', Validators.email],
    address: ['', [Validators.required, Validators.minLength(5)]],
    idType: ['Aadhaar' as IdType, Validators.required],
    idNumber: ['', idNumberFor],
    nomineeName: ['', Validators.required],
    nomineeRelation: ['', Validators.required],
    shareCapital: [1000, [Validators.required, Validators.min(100)]],
  });

  ngOnInit(): void {
    this.form.controls.idType.valueChanges.subscribe(() => this.form.controls.idNumber.updateValueAndValidity());
    const m = this.members.byId(this.id());
    if (m) {
      this.form.patchValue({ ...m, dob: m.dob.slice(0, 10) });
      this.form.controls.shareCapital.disable();
    }
  }

  submit(): void {
    this.error.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const data = { ...v, idNumber: v.idNumber.trim(), name: v.name.trim() };

    if (this.isEdit()) {
      const { shareCapital: _ignored, ...patch } = data;
      const r = this.banking.updateMember(this.id()!, patch);
      if (!r.ok) return this.error.set(r.error ?? 'Could not save.');
      this.toast.success('Member updated.');
      this.router.navigate(['/members', this.id()]);
    } else {
      const r = this.banking.registerMember(data);
      if (!r.ok) return this.error.set(r.error ?? 'Could not register.');
      this.toast.success(`Member ${r.data!.memberNo} registered.`);
      this.router.navigate(['/members', r.data!.id]);
    }
  }
}
