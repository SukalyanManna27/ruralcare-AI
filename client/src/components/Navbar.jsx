import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/constants';
import { Button } from './ui';

export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          className="flex h-10 w-10 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <span className="text-xl leading-none">☰</span>
        </button>
        <span className="text-base font-semibold text-brand-700">RuralCare</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium leading-tight">{user.name}</p>
          <p className="text-xs leading-tight text-slate-500">
            {ROLE_LABELS[user.role]}
            {user.facility?.name ? ` · ${user.facility.name}` : ''}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={logout}>
          Log out
        </Button>
      </div>
    </header>
  );
}
