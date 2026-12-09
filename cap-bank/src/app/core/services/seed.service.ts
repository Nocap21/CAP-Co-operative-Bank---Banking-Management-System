import { Injectable, inject } from '@angular/core';
import { AccountService } from './account.service';
import { AuditService } from './audit.service';
import { DepositService } from './deposit.service';
import { LedgerService } from './ledger.service';
import { LoanService } from './loan.service';
import { MemberService, NewMember } from './member.service';
import { Gender, IdType } from '../models';
import { addMonths, daysAgoIso, round2 } from '../utils';

type P = [string, string, Gender, string, string, string, IdType, string, string, string, number];

const PEOPLE: P[] = [
  ['Rajesh Kumar', '1984-03-12', 'Male', '9811122233', 'rajesh.kumar@example.com', '12 Gandhi Nagar, Pune', 'Aadhaar', '234512349871', 'Sunita Kumar', 'Spouse', 5000],
  ['Priya Deshmukh', '1991-07-25', 'Female', '9822233344', 'priya.d@example.com', '45 Shivaji Road, Pune', 'PAN', 'ABCPD1234E', 'Anand Deshmukh', 'Father', 2000],
  ['Mohammed Iqbal', '1979-11-02', 'Male', '9833344455', 'iqbal.m@example.com', '8 Camp Street, Pune', 'Aadhaar', '345623451982', 'Fatima Iqbal', 'Spouse', 10000],
  ['Lakshmi Narayanan', '1968-01-30', 'Female', '9844455566', 'lakshmi.n@example.com', '77 Temple Lane, Pune', 'Voter ID', 'MH1234567', 'Ramesh Narayanan', 'Son', 5000],
  ['Suresh Patil', '1975-09-18', 'Male', '9855566677', 'suresh.patil@example.com', 'Village Wadgaon, Pune', 'Aadhaar', '456734562093', 'Kavita Patil', 'Spouse', 3000],
  ['Anjali Menon', '1995-05-09', 'Female', '9866677788', 'anjali.menon@example.com', '23 Lake View, Pune', 'PAN', 'BCDPM5678F', 'Gopal Menon', 'Father', 1000],
];

const OPENING = [180000, 65000, 250000, 90000, 45000, 30000];

@Injectable({ providedIn: 'root' })
export class SeedService {
  private members = inject(MemberService);
  private accounts = inject(AccountService);
  private ledger = inject(LedgerService);
  private loans = inject(LoanService);
  private fds = inject(DepositService);
  private audit = inject(AuditService);

  /** Fills the system with sample data the first time it runs. */
  run(): void {
    if (this.members.items().length > 0) return;

    const savings: string[] = [];
    PEOPLE.forEach((p, i) => {
      const data: NewMember = {
        name: p[0], dob: p[1], gender: p[2], phone: p[3], email: p[4], address: p[5],
        idType: p[6], idNumber: p[7], nomineeName: p[8], nomineeRelation: p[9], shareCapital: p[10],
      };
      const m = this.members.create(data, daysAgoIso(90 - i * 5)).data!;
      const acc = this.accounts.create(m.id, 'SAVINGS', undefined, daysAgoIso(88 - i * 5));
      this.ledger.post(acc.id, 'CR', OPENING[i], 'OPENING', 'Account opening deposit', daysAgoIso(88 - i * 5));
      savings.push(acc.id);
    });

    // A current account and a recurring deposit.
    const m0 = this.members.items()[0];
    const cur = this.accounts.create(m0.id, 'CURRENT', undefined, daysAgoIso(60));
    this.ledger.post(cur.id, 'CR', 75000, 'OPENING', 'Account opening deposit', daysAgoIso(60));
    const m1 = this.members.items()[1];
    const rd = this.accounts.create(m1.id, 'RD', 1000, daysAgoIso(45));
    this.ledger.post(rd.id, 'CR', 1000, 'OPENING', 'Account opening deposit', daysAgoIso(45));
    this.ledger.post(rd.id, 'CR', 1000, 'DEPOSIT', 'Monthly installment', daysAgoIso(14));

    // A week of counter activity so the dashboard has a trend.
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let d = 6; d >= 0; d--) {
      const count = 3 + Math.floor(rnd() * 4);
      for (let k = 0; k < count; k++) {
        const acc = savings[Math.floor(rnd() * savings.length)];
        const amt = Math.round((500 + rnd() * 9500) / 100) * 100;
        if (rnd() < 0.6) this.ledger.post(acc, 'CR', amt, 'DEPOSIT', 'Cash deposit', daysAgoIso(d));
        else this.ledger.post(acc, 'DR', amt, 'WITHDRAWAL', 'Cash withdrawal', daysAgoIso(d));
      }
    }

    // Fixed deposits: one running, one matured and waiting to be closed.
    const mk = (idx: number, principal: number, months: number, startDaysAgo: number, rate: number) => {
      const m = this.members.items()[idx];
      const start = daysAgoIso(startDaysAgo);
      this.ledger.post(savings[idx], 'DR', principal, 'FD_OPEN', 'Fixed deposit opened', start);
      this.fds.create({
        memberId: m.id, accountId: savings[idx], principal, rate, tenureMonths: months,
        startDate: start, maturityDate: addMonths(start, months),
        maturityAmount: this.fds.maturityAmount(principal, rate, months),
      });
    };
    mk(0, 100000, 12, 60, 6.5);
    mk(2, 50000, 12, 400, 6.5);

    // Loans in every state.
    const mem = this.members.items();
    const personal = this.loans.create(
      { memberId: mem[1].id, accountId: savings[1], type: 'PERSONAL', purpose: 'Home renovation', principal: 200000, rate: 12.5, tenureMonths: 24, emi: this.loans.calcEmi(200000, 12.5, 24) },
      daysAgoIso(75),
    );
    const sched = this.loans.buildSchedule(200000, 12.5, 24, daysAgoIso(70));
    sched[0] = { ...sched[0], paid: true, paidOn: daysAgoIso(40) };
    this.loans.update(personal.id, { status: 'ACTIVE', decidedBy: 'Meera Nair', decidedOn: daysAgoIso(72), disbursedOn: daysAgoIso(70), schedule: sched });
    this.ledger.post(savings[1], 'CR', 200000, 'LOAN_DISBURSAL', `Loan ${personal.loanNo} disbursed`, daysAgoIso(70));
    this.ledger.post(savings[1], 'DR', personal.emi, 'EMI', `EMI 1/24 for ${personal.loanNo}`, daysAgoIso(40));

    const agri = this.loans.create(
      { memberId: mem[4].id, accountId: savings[4], type: 'AGRICULTURE', purpose: 'Irrigation pump', principal: 60000, rate: 7, tenureMonths: 12, emi: this.loans.calcEmi(60000, 7, 12) },
      daysAgoIso(25),
    );
    this.loans.update(agri.id, {
      status: 'ACTIVE', decidedBy: 'Meera Nair', decidedOn: daysAgoIso(22), disbursedOn: daysAgoIso(20),
      schedule: this.loans.buildSchedule(60000, 7, 12, daysAgoIso(20)),
    });
    this.ledger.post(savings[4], 'CR', 60000, 'LOAN_DISBURSAL', `Loan ${agri.loanNo} disbursed`, daysAgoIso(20));

    this.loans.create(
      { memberId: mem[3].id, accountId: savings[3], type: 'GOLD', purpose: 'Daughter wedding expenses', principal: 150000, rate: 9.5, tenureMonths: 18, emi: this.loans.calcEmi(150000, 9.5, 18) },
      daysAgoIso(1),
    );
    const home = this.loans.create(
      { memberId: mem[2].id, accountId: savings[2], type: 'HOME', purpose: 'Flat purchase', principal: 1500000, rate: 8.75, tenureMonths: 180, emi: this.loans.calcEmi(1500000, 8.75, 180) },
      daysAgoIso(6),
    );
    this.loans.update(home.id, { status: 'APPROVED', decidedBy: 'Meera Nair', decidedOn: daysAgoIso(2), remarks: 'Documents verified' });
    const veh = this.loans.create(
      { memberId: mem[5].id, accountId: savings[5], type: 'VEHICLE', purpose: 'Two-wheeler', principal: 80000, rate: 10, tenureMonths: 24, emi: this.loans.calcEmi(80000, 10, 24) },
      daysAgoIso(10),
    );
    this.loans.update(veh.id, { status: 'REJECTED', decidedBy: 'Meera Nair', decidedOn: daysAgoIso(8), remarks: 'Insufficient account history' });

    this.audit.log('SYSTEM_SEED', `Sample data loaded (${round2(PEOPLE.length)} members)`, daysAgoIso(90));
  }
}
