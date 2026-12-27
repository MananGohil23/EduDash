import React, { useState } from "react";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { FaCheck, FaEye, FaEyeSlash, FaUserGraduate } from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import { useUser } from "../../context/UserContext";
import { registerUser } from "../../services/authService";
import ThemeToggle from "../../components/ThemeToggle";
import logo from "../../assets/logo.png";

const Register = () => {
  const { isLoggedIn, login } = useAuth();
  const { setUser } = useUser();
  const navigate = useNavigate();

  const [enteredUsername, setEnteredUsername] = useState("");
  const [enteredPassword, setEnteredPassword] = useState("");
  const [studentID, setStudentID] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (!enteredUsername || !enteredPassword) {
      setError("Username and password are required.");
      return;
    }

    if (enteredPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const data = await registerUser({
        username: enteredUsername,
        password: enteredPassword,
        studentID,
        collegeName,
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
        err.response?.data?.message || "Registration failed. Please try again."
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
          <span className="nb-badge">New account</span>
          <FaUserGraduate className="mt-6 h-12 w-12 text-primary" />
          <h2 className="nb-display mt-4 text-white">
            Everything you need for a great semester.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/80">
            Create your account in seconds and bring your attendance,
            assignments and lectures together.
          </p>
          <ul className="mt-8 space-y-3 text-[13px] font-semibold">
            {[
              "One dashboard for your whole semester",
              "Instant PDF attendance analytics",
              "Curated lectures for every subject",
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
          Free to use. Built for students.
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
            <span className="nb-badge nb-badge-primary">Get started</span>
            <h1 className="nb-display mt-3 text-[27px]">Create your account</h1>
            <p className="mt-2 text-[13px] text-muted">
              Set up your student dashboard in a few steps.
            </p>

            <form onSubmit={handleRegister} className="mt-6 space-y-4">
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
                  placeholder="Choose a username"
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
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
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

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="studentID" className="nb-label mb-1.5">
                    Student ID
                  </label>
                  <input
                    id="studentID"
                    type="text"
                    placeholder="e.g. 1234567890"
                    value={studentID}
                    onChange={(e) => setStudentID(e.target.value)}
                    className="nb-input"
                  />
                </div>

                <div>
                  <label htmlFor="collegeName" className="nb-label mb-1.5">
                    College
                  </label>
                  <input
                    id="collegeName"
                    type="text"
                    placeholder="Your college"
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    className="nb-input"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="nb-btn nb-btn-primary nb-btn-block"
              >
                {loading ? "Creating account…" : "Create account"}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-[13px] text-muted">
            Already have an account?{" "}
            <Link to="/login" className="nb-link text-ink">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Register;
