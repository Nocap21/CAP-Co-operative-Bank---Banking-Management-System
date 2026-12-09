import { Injectable } from '@angular/core';
import { Collection } from '../collection';
import { Result, Role, Staff } from '../models';
import { fail, nowIso, ok, uid } from '../utils';

const SEED: Staff[] = [
  { id: 'st-admin', name: 'Vedant Jain', username: 'admin', password: 'admin123', role: 'ADMIN', active: true, createdOn: nowIso() },
  { id: 'st-manager', name: 'Harsh  Jain', username: 'manager', password: 'manager123', role: 'MANAGER', active: true, createdOn: nowIso() },
  { id: 'st-teller', name: 'Rahul Magdum', username: 'teller', password: 'teller123', role: 'TELLER', active: true, createdOn: nowIso() },
];

@Injectable({ providedIn: 'root' })
export class StaffService {
  private readonly col = new Collection<Staff>('cap_staff', SEED);
  readonly items = this.col.items;

  byUsername(username: string): Staff | undefined {
    const u = username.trim().toLowerCase();
    return this.items().find((s) => s.username.toLowerCase() === u);
  }

  create(name: string, username: string, role: Role, password: string): Result<Staff> {
    if (this.byUsername(username)) return fail('That username is already taken.');
    const s: Staff = {
      id: uid(),
      name: name.trim(),
      username: username.trim().toLowerCase(),
      password,
      role,
      active: true,
      createdOn: nowIso(),
    };
    return ok(this.col.add(s));
  }

  setActive(id: string, active: boolean): void {
    this.col.update(id, { active });
  }

  setPassword(id: string, password: string): void {
    this.col.update(id, { password });
  }
}
