import React from "react";
import { NavLink } from "react-router-dom";
import {
  FaHome,
  FaClipboardCheck,
  FaVideo,
  FaTasks,
  FaRobot,
  FaUser,
  FaSignOutAlt,
  FaTimes,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useUser } from "../context/UserContext";
import ThemeToggle from "./ThemeToggle";
import logo from "../assets/logo.png";

const navItems = [
  { to: "/home", label: "Dashboard", icon: FaHome },
  { to: "/attendance", label: "Attendance", icon: FaClipboardCheck },
  { to: "/learning/lectures", label: "Lectures", icon: FaVideo },
  { to: "/learning/assignments", label: "Assignments", icon: FaTasks },
  { to: "/learning/tutor", label: "AI Tutor", icon: FaRobot },
  { to: "/profile", label: "Profile", icon: FaUser },
];

const Sidebar = ({ open, onClose }) => {
  const { logout } = useAuth();
  const { user } = useUser();

  const initial = (user?.username || "U").charAt(0).toUpperCase();

  const closeOnMobile = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      onClose();
    }
  };

  return (
    <>
      <div
        className={`nb-overlay fixed inset-0 z-40 transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="app-sidebar"
        aria-label="Main navigation"
        aria-hidden={!open}
        inert={!open}
        className={`nb-sidebar fixed inset-y-0 left-0 z-50 flex w-72 flex-col transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b-[3px] border-line px-5">
          <NavLink
            to="/home"
            className="group flex items-center gap-3"
            onClick={closeOnMobile}
          >
            <span className="nb-tile nb-tile-primary h-11 w-11">
              <img src={logo} alt="" className="h-6 w-6" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-[17px] font-black tracking-tight text-ink">
                EduDash
              </span>
              <span className="nb-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                Student Dashboard
              </span>
            </span>
          </NavLink>

          <button
            className="nb-btn nb-btn-icon nb-btn-sm"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <FaTimes className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5">
          <p className="nb-kicker px-2 pb-3">Menu</p>
          <ul className="space-y-2">
            {navItems.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={closeOnMobile}
                  className={({ isActive }) =>
                    `nb-navlink ${isActive ? "is-active" : ""}`
                  }
                >
                  <Icon className="h-[18px] w-[18px]" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t-[3px] border-line p-4">
          <div className="mb-3 flex items-center gap-2 rounded-brutal border-[3px] border-line bg-card p-2.5 shadow-brutal-sm">
            <span className="nb-avatar h-9 w-9 text-sm">{initial}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-extrabold text-ink">
                {user?.username || "Student"}
              </p>
              <p className="nb-mono truncate text-[10px] font-medium uppercase tracking-wider text-muted">
                {user?.collegeName || "EduDash member"}
              </p>
            </div>
            <ThemeToggle className="!h-9 !w-9 shadow-brutal-sm" />
          </div>
          <button
            onClick={logout}
            className="nb-btn nb-btn-danger nb-btn-block"
          >
            <FaSignOutAlt className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
