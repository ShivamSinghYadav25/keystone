import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Building2,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { NAV_ITEMS } from "../lib/constants";

const ICONS = {
  LayoutDashboard,
  ClipboardList,
  History,
  Building2,
  MapPin,
  Wrench,
  Mail,
  Users,
};

function visibleItems(can, hasRole, role) {
  return NAV_ITEMS.filter((item) => {
    if (item.roles && item.roles.length > 0) {
      return hasRole(item.roles);
    }
    if (item.permissions && item.permissions.length > 0) {
      return can(item.permissions);
    }
    return true;
  }).map((item) => ({
    ...item,
    displayLabel:
      role === "CUSTOMER" && item.customerLabel
        ? item.customerLabel
        : item.label,
  }));
}

export default function Layout() {
  const { user, role, logout, can, hasRole, fullName } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const items = visibleItems(can, hasRole, role);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-2">
      {items.map((item) => {
        const Icon = ICONS[item.icon] ?? ClipboardList;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.displayLabel}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  const brand = (
    <Link
      to="/"
      className="flex items-center gap-2 px-4 py-4 text-white"
      onClick={() => setOpen(false)}
    >
      <span className="rounded-lg bg-brand-600 p-1.5">
        <ShieldCheck className="h-4 w-4" />
      </span>
      <span className="text-base font-bold tracking-tight">Keystones</span>
    </Link>
  );

  const footer = (
    <div className="border-t border-slate-800 px-3 py-3">
      <p className="truncate text-sm font-semibold text-white">{fullName}</p>
      <p className="truncate text-xs text-slate-400">{user?.email}</p>
      <span className="mt-1 inline-flex rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-200">
        {role}
      </span>
      <button
        type="button"
        onClick={handleLogout}
        className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Sign out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside className="hidden w-60 shrink-0 flex-col bg-slate-900 lg:flex">
        {brand}
        {nav}
        {footer}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-30 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex h-full w-64 flex-col bg-slate-900">
            <div className="flex items-center justify-between">
              {brand}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mr-3 rounded-md p-1 text-slate-400 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="flex items-center gap-1.5 font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            Keystones
          </span>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
