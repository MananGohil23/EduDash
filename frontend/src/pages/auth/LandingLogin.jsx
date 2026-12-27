import React, { useState } from "react";
import { useNavigate, Link, Navigate } from "react-router-dom";
import {
  FaGraduationCap,
  FaCheck,
  FaEye,
  FaEyeSlash,
} from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import { useUser } from "../../context/UserContext";
import { loginUser } from "../../services/authService";
import ThemeToggle from "../../components/ThemeToggle";
import logo from "../../assets/logo.png";

const LandingLogin = () => {
  const { isLoggedIn, login } = useAuth();
  const { setUser } = useUser();
  const navigate = useNavigate();

  const [enteredUsername, setEnteredUsername] = useState("");
  const [enteredPassword, setEnteredPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!enteredUsername || !enteredPassword) {
      setError("Please enter your username and password.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const data = await loginUser({
        username: enteredUsername,
        password: enteredPassword,
      });

      login(data.token);
      setUser({
        username: data.username,
        studentID: data.studentID,
        collegeName: data.collegeName,
        role: data.role,
      });

      navigate("/home");
    } catch (err) {
      console.log(err);
      setError(
        err.response?.data?.message || "Invalid credentials. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (isLoggedIn) {
    return <Navigate to="/home" />;
  }

  return (
    <div className="relative grid min-h-screen bg-surface lg:grid-cols-2">
      <div className="absolute right-5 top-5 z-20">
        <ThemeToggle />
      </div>

      <div className="relative hidden overflow-hidden border-r-[3px] border-line nb-solid-secondary p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="nb-dots absolute inset-0" />
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border-[3px] border-white/30" />
        <div className="absolute -bottom-24 -left-16 h-72 w-72 rotate-12 border-[3px] border-white/20" />

        <div className="relative flex items-center gap-3">
          <span className="nb-tile nb-tile-primary h-11 w-11">
            <img src={logo} alt="" className="h-6 w-6" />
          </span>
          <span className="text-[21px] font-black tracking-tight">EduDash</span>
          <span className="nb-badge ml-auto">Student OS</span>
        </div>

        <div className="relative max-w-md">
          <span className="nb-badge">Welcome back</span>
          <FaGraduationCap className="mt-6 h-12 w-12 text-primary" />
          <h2 className="nb-display mt-4 text-white">
            Your entire academic life. One loud dashboard.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/80">
            Track attendance, stay ahead of assignments, and learn from curated
            lecture playlists — all in one place.
          </p>
          <ul className="mt-8 space-y-3 text-[13px] font-semibold">
            {[
              "Attendance analytics from a single PDF",
              "Assignment deadlines that never slip",
              "7 subjects of curated video lectures",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-brutal-sm border-2 border-line bg-primary text-[10px] text-on-primary">
                  <FaCheck />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="nb-mono relative text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
          Welcome back. Pick up where you left off.
        </p>
      </div>

      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <span className="nb-tile nb-tile-primary h-10 w-10">
              <img src={logo} alt="" className="h-6 w-6" />
            </span>
            <span className="text-[21px] font-black tracking-tight text-ink">
              EduDash
            </span>
          </div>

          <div className="nb-card p-6 sm:p-8">
            <span className="nb-badge nb-badge-primary">Sign in</span>
            <h1 className="nb-display mt-3 text-[27px]">Welcome back</h1>
            <p className="mt-2 text-[13px] text-muted">
              Sign in to access your student dashboard.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-5">
              {error && (
                <div className="nb-alert nb-alert-error">{error}</div>
              )}

              <div>
                <label htmlFor="username" className="nb-label mb-1.5">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. manan.gohil"
                  value={enteredUsername}
                  onChange={(e) => setEnteredUsername(e.target.value)}
                  className="nb-input"
                />
              </div>

              <div>
                <label htmlFor="password" className="nb-label mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={enteredPassword}
                    onChange={(e) => setEnteredPassword(e.target.value)}
                    className="nb-input pr-14"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-brutal-sm border-2 border-line bg-primary text-[13px] text-on-primary"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="nb-btn nb-btn-primary nb-btn-block"
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-[13px] text-muted">
            Don&apos;t have an account?{" "}
            <Link to="/" className="nb-link text-ink">
              Create one
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default LandingLogin;
