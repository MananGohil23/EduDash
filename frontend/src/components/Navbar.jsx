import React, { useEffect, useRef, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { FaBars, FaBell, FaSignOutAlt } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useUser } from "../context/UserContext";
import ThemeToggle from "./ThemeToggle";
import { announcements } from "../data/announcements";

const pageTitles = {
  "/home": { title: "Dashboard", subtitle: "Academic overview" },
  "/attendance": {
    title: "Attendance",
    subtitle: "Upload & track subject-wise attendance",
  },
  "/learning/lectures": {
    title: "Lectures",
    subtitle: "Curated video playlists",
  },
  "/learning/assignments": {
    title: "Assignments",
    subtitle: "Plan, track and submit coursework",
  },
  "/profile": { title: "Profile", subtitle: "Student details & insights" },
};

const Navbar = ({ onMenuClick, sidebarOpen = true }) => {
  const { pathname } = useLocation();
  const { logout } = useAuth();
  const { user } = useUser();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unread, setUnread] = useState(true);
  const notificationsRef = useRef(null);

  const meta = pageTitles[pathname] || { title: "EduDash", subtitle: "" };
  const initial = (user?.username || "U").charAt(0).toUpperCase();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setNotificationsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const toggleNotifications = () => {
    setNotificationsOpen((open) => !open);
    setUnread(false);
  };

  return (
    <header className="nb-topbar sticky top-0 z-30">
      <div className="mx-auto flex h-20 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          className="nb-btn nb-btn-icon"
          onClick={onMenuClick}
          aria-label={sidebarOpen ? "Hide navigation" : "Show navigation"}
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
        >
          <FaBars className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[21px] font-black tracking-tight text-ink">
            {meta.title}
          </h1>
          <p className="nb-mono hidden truncate text-[10px] font-bold uppercase tracking-[0.14em] text-muted sm:block">
            {meta.subtitle}
          </p>
        </div>

        <ThemeToggle />

        <div className="relative hidden sm:block" ref={notificationsRef}>
          <button
            className="nb-btn nb-btn-icon"
            onClick={toggleNotifications}
            aria-label="Notifications"
            aria-haspopup="true"
            aria-expanded={notificationsOpen}
            title="Notifications"
          >
            <FaBell className="h-4 w-4" />
            {unread && (
              <span className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 rounded-full border-2 border-line bg-danger" />
            )}
          </button>

          {notificationsOpen && (
            <div className="nb-card absolute right-0 top-full z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden">
              <div className="flex items-center justify-between border-b-[3px] border-line bg-primary px-4 py-3">
                <h3 className="text-[13px] font-extrabold uppercase tracking-wide text-on-primary">
                  Notifications
                </h3>
                <span className="nb-badge nb-badge-secondary">
                  {announcements.length} new
                </span>
              </div>

              <ul className="max-h-80 overflow-y-auto bg-card">
                {announcements.map((item) => (
                  <li
                    key={item.id}
                    className="flex gap-3 border-b-2 border-surface-2 px-4 py-3 last:border-0"
                  >
                    <span
                      className={`mt-1 h-3 w-3 shrink-0 border-2 border-line ${item.tone}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13px] font-extrabold text-ink">
                          {item.title}
                        </p>
                        <span className="nb-mono shrink-0 text-[10px] font-medium uppercase text-muted">
                          {item.time}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                        {item.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="border-t-[3px] border-line px-4 py-2.5 text-center">
                <Link
                  to="/home"
                  onClick={() => setNotificationsOpen(false)}
                  className="nb-mono text-[11px] font-bold uppercase tracking-wider text-secondary hover:underline"
                >
                  View all announcements
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="nb-panel hidden items-center gap-2.5 py-1.5 pl-1.5 pr-3 md:flex">
          <span className="nb-avatar h-9 w-9 rounded-brutal-sm text-sm">
            {initial}
          </span>
          <span className="flex max-w-[10rem] flex-col leading-tight">
            <span className="truncate text-[13px] font-extrabold text-ink">
              {user?.username || "Student"}
            </span>
            <span className="nb-mono truncate text-[10px] font-medium uppercase tracking-wider text-muted">
              {user?.studentID || "Student"}
            </span>
          </span>
        </div>

        <button
          onClick={logout}
          className="nb-btn nb-btn-icon nb-btn-danger !hidden sm:!inline-flex"
          aria-label="Sign out"
          title="Sign out"
        >
          <FaSignOutAlt className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
