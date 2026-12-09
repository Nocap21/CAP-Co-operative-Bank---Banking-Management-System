export type Role = 'ADMIN' | 'MANAGER' | 'TELLER';

export interface Staff {
  id: string;
  name: string;
  username: string;
  password: string; // DEMO ONLY: a real system must store a salted hash on a server
  role: Role;
  active: boolean;
  createdOn: string;
}

export type Gender = 'Male' | 'Female' | 'Other';
export type IdType = 'Aadhaar' | 'PAN' | 'Voter ID' | 'Driving Licence';

export interface Member {
  id: string;
  memberNo: string;
  name: string;
  dob: string;
  gender: Gender;
  phone: string;
  email: string;
  address: string;
  idType: IdType;
  idNumber: string;
  nomineeName: string;
  nomineeRelation: string;
  shareCapital: number;
  joinedOn: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export type AccountType = 'SAVINGS' | 'CURRENT' | 'RD';
export type AccountStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED';

export interface Account {
  id: string;
  accountNo: string;
  memberId: string;
  type: AccountType;
  balance: number;
  status: AccountStatus;
  openedOn: string;
  rdInstallment?: number;
}

export type TxnType =
  | 'OPENING'
  | 'DEPOSIT'
  | 'WITHDRAWAL'
  | 'TRANSFER'
  | 'LOAN_DISBURSAL'
  | 'EMI'
  | 'FD_OPEN'
  | 'FD_CLOSE'
  | 'INTEREST';

export interface Txn {
  id: string;
  ref: string;
  date: string;
  accountId: string;
  accountNo: string;
  type: TxnType;
  direction: 'CR' | 'DR';
  amount: number;
  balanceAfter: number;
  narration: string;
  staffName: string;
}

export type LoanType = 'PERSONAL' | 'GOLD' | 'HOME' | 'VEHICLE' | 'AGRICULTURE';
export type LoanStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'CLOSED';

export interface Installment {
  no: number;
  dueDate: string;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
  paid: boolean;
  paidOn?: string;
}

export interface Loan {
  id: string;
  loanNo: string;
  memberId: string;
  accountId: string;
  type: LoanType;
  purpose: string;
  principal: number;
  rate: number;
  tenureMonths: number;
  emi: number;
  status: LoanStatus;
  appliedOn: string;
  decidedBy?: string;
  decidedOn?: string;
  remarks?: string;
  disbursedOn?: string;
  schedule: Installment[];
}

export interface FixedDeposit {
  id: string;
  fdNo: string;
  memberId: string;
  accountId: string;
  principal: number;
  rate: number;
  tenureMonths: number;
  startDate: string;
  maturityDate: string;
  maturityAmount: number;
  status: 'ACTIVE' | 'CLOSED' | 'PREMATURE';
  closedOn?: string;
  payout?: number;
}

export interface AuditEntry {
  id: string;
  date: string;
  actor: string;
  action: string;
  details: string;
}

export interface Settings {
  bankName: string;
  branch: string;
  ifsc: string;
  savingsRate: number;
  loanRates: Record<LoanType, number>;
  fdRates: { upTo12: number; upTo36: number; above36: number };
  minBalance: Record<AccountType, number>;
  tellerWithdrawLimit: number;
}

export interface Result<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Administrator',
  MANAGER: 'Branch Manager',
  TELLER: 'Teller',
};

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  SAVINGS: 'Savings',
  CURRENT: 'Current',
  RD: 'Recurring Deposit',
};

export const LOAN_TYPE_LABEL: Record<LoanType, string> = {
  PERSONAL: 'Personal Loan',
  GOLD: 'Gold Loan',
  HOME: 'Home Loan',
  VEHICLE: 'Vehicle Loan',
  AGRICULTURE: 'Agriculture Loan',
};
