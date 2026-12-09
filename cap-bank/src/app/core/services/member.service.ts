import { Injectable, computed, inject } from '@angular/core';
import { Collection } from '../collection';
import { Member, Result } from '../models';
import { fail, nowIso, ok, uid } from '../utils';
import { SequenceService } from './sequence.service';

export type NewMember = Omit<Member, 'id' | 'memberNo' | 'joinedOn' | 'status'>;

@Injectable({ providedIn: 'root' })
export class MemberService {
  private seq = inject(SequenceService);
  private readonly col = new Collection<Member>('cap_members');

  readonly items = this.col.items;
  readonly active = computed(() => this.items().filter((m) => m.status === 'ACTIVE'));

  byId(id: string | null | undefined): Member | undefined {
    return this.col.get(id);
  }

  nameOf(id: string): string {
    return this.byId(id)?.name ?? 'Unknown';
  }

  create(data: NewMember, joinedOn: string = nowIso()): Result<Member> {
    if (this.items().some((m) => m.idNumber.toLowerCase() === data.idNumber.toLowerCase())) {
      return fail('A member with this ID number is already registered.');
    }
    const m: Member = { ...data, id: uid(), memberNo: this.seq.memberNo(), joinedOn, status: 'ACTIVE' };
    return ok(this.col.add(m));
  }

  update(id: string, patch: Partial<Member>): Result {
    if (patch.idNumber) {
      const dup = this.items().some(
        (m) => m.id !== id && m.idNumber.toLowerCase() === patch.idNumber!.toLowerCase(),
      );
      if (dup) return fail('Another member already uses this ID number.');
    }
    this.col.update(id, patch);
    return ok();
  }
}
