import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NAV_ITEMS } from '../utils/navigation';

// Fixed on large screens. On phones it slides in over the page when `open` is true.
export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const items = NAV_ITEMS[user.role] || [];

  const linkClass = ({ isActive }) =>
    `block rounded-md px-3 py-2.5 text-sm font-medium ${
      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed bottom-0 left-0 top-14 z-40 w-60 overflow-y-auto border-r border-slate-200 bg-white p-3 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav aria-label="Main" className="space-y-1">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass} onClick={onClose}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
