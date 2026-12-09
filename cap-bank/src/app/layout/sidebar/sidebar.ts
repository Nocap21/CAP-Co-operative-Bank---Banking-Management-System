import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Role } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { SettingsService } from '../../core/services/settings.service';

interface NavItem {
  label: string;
  icon: string;
  link: string;
  roles?: Role[];
}
interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV: NavGroup[] = [
  { title: 'Overview', items: [{ label: 'Dashboard', icon: '▦', link: '/dashboard' }] },
  {
    title: 'Customers',
    items: [
      { label: 'Members', icon: '👥', link: '/members' },
      { label: 'Accounts', icon: '🏦', link: '/accounts' },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Counter', icon: '💵', link: '/counter' },
      { label: 'Day Book', icon: '📒', link: '/day-book' },
    ],
  },
  {
    title: 'Lending & Deposits',
    items: [
      { label: 'Loans', icon: '📄', link: '/loans' },
      { label: 'EMI Calculator', icon: '🧮', link: '/loan-calculator' },
      { label: 'Fixed Deposits', icon: '🔒', link: '/deposits' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Reports', icon: '📊', link: '/reports', roles: ['ADMIN', 'MANAGER'] },
      { label: 'Audit Log', icon: '🕵', link: '/audit', roles: ['ADMIN', 'MANAGER'] },
      { label: 'Staff', icon: '🧑‍💼', link: '/staff', roles: ['ADMIN'] },
      { label: 'Settings', icon: '⚙', link: '/settings', roles: ['ADMIN'] },
    ],
  },
];

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  private auth = inject(AuthService);
  protected settings = inject(SettingsService).settings;

  open = input(false);
  navigate = output<void>();

  groups = computed(() =>
    NAV.map((g) => ({
      title: g.title,
      items: g.items.filter((i) => !i.roles || this.auth.hasRole(...i.roles)),
    })).filter((g) => g.items.length > 0),
  );
}
