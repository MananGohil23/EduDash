import React, { useMemo } from "react";
import {
  FaIdBadge,
  FaUniversity,
  FaTrophy,
  FaChartLine,
  FaExclamationTriangle,
  FaInfoCircle,
} from "react-icons/fa";
import profilePic from "../../assets/profile_pic.jpg";
import { useAttendance } from "../../context/AttendanceContext";
import { useUser } from "../../context/UserContext";

const Profile = () => {
  const { attendanceData } = useAttendance();
  const { user } = useUser();

  const subjects = useMemo(
    () => Object.entries(attendanceData).filter(([name]) => name !== ""),
    [attendanceData]
  );

  const overall = useMemo(
    () =>
      subjects.reduce(
        (acc, [, data]) => {
          acc.present += data.present;
          acc.total += data.total;
          return acc;
        },
        { present: 0, total: 0 }
      ),
    [subjects]
  );

  const overallPercentage =
    overall.total > 0
      ? ((overall.present / overall.total) * 100).toFixed(2)
      : 0;

  const subjectStats = useMemo(
    () =>
      subjects.map(([name, data]) => ({
        name,
        percentage:
          data.total > 0
            ? Number(((data.present / data.total) * 100).toFixed(2))
            : 0,
      })),
    [subjects]
  );

  const bestSubject =
    subjectStats.length > 0
      ? subjectStats.reduce((a, b) => (a.percentage > b.percentage ? a : b))
      : null;

  const worstSubject =
    subjectStats.length > 0
      ? subjectStats.reduce((a, b) => (a.percentage < b.percentage ? a : b))
      : null;

  const hasData = subjects.length > 0;

  const initials = (user?.username || "S").charAt(0).toUpperCase();

  return (
    <div className="space-y-8">
      <section className="nb-card overflow-hidden">
        <div className="relative h-24 border-b-[3px] border-line nb-solid-secondary">
          <div className="nb-dots absolute inset-0" />
          <span className="nb-badge absolute right-4 top-4">Student profile</span>
        </div>

        <div className="flex flex-col items-center gap-5 px-6 pb-7 sm:flex-row sm:items-end">
          <div className="-mt-14 h-28 w-28 shrink-0 overflow-hidden rounded-brutal border-[3px] border-line bg-card shadow-brutal">
            <img
              src={profilePic}
              alt={user?.username || "Profile"}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex-1 text-center sm:pb-1 sm:text-left">
            <span className="nb-badge nb-badge-primary">Student</span>
            <h1 className="nb-display mt-2 text-[27px]">
              {user?.username || "Student"}
            </h1>
            <p className="nb-kicker mt-1 truncate">
              {user?.collegeName || "EduDash member"}
            </p>
          </div>

          <div className="nb-avatar h-12 w-12 text-lg sm:mb-1">{initials}</div>
        </div>

        <div className="grid border-t-[3px] border-line sm:grid-cols-2">
          <div className="flex items-center gap-4 border-b-[3px] border-line px-6 py-5 sm:border-b-0 sm:border-r-[3px]">
            <span className="nb-tile nb-tile-secondary h-11 w-11">
              <FaIdBadge />
            </span>
            <div className="min-w-0">
              <p className="nb-kicker">Student ID</p>
              <p className="truncate text-[15px] font-extrabold text-ink">
                {user?.studentID || "Not provided"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 px-6 py-5">
            <span className="nb-tile nb-tile-success h-11 w-11">
              <FaUniversity />
            </span>
            <div className="min-w-0">
              <p className="nb-kicker">College</p>
              <p className="truncate text-[15px] font-extrabold text-ink">
                {user?.collegeName ||
                  "Dwarkadas J. Sanghvi College of Engineering"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {!hasData && (
        <div className="nb-note">
          <FaInfoCircle className="mt-0.5 shrink-0 text-secondary" />
          No attendance data yet. Upload your attendance report from the
          Attendance page to unlock subject insights and best/worst subject
          analysis.
        </div>
      )}

      {hasData && (
        <>
          <section className="grid gap-5 md:grid-cols-3">
            <div className="nb-card nb-lift !bg-primary p-6 text-on-primary">
              <div className="flex items-center justify-between gap-3">
                <span className="nb-mono text-[11px] font-bold uppercase tracking-[0.12em]">
                  Overall attendance
                </span>
                <span className="nb-tile nb-tile-ink h-10 w-10 text-sm">
                  <FaChartLine />
                </span>
              </div>
              <p className="mt-3 text-[35px] font-black leading-none">
                {overallPercentage}%
              </p>
            </div>

            <div className="nb-card nb-lift !bg-success p-6 text-[#0B1B10]">
              <div className="flex items-center justify-between gap-3">
                <span className="nb-mono text-[11px] font-bold uppercase tracking-[0.12em]">
                  Best subject
                </span>
                <span className="nb-tile h-10 w-10 text-sm">
                  <FaTrophy />
                </span>
              </div>
              <p className="mt-3 truncate text-[21px] font-black leading-tight">
                {bestSubject?.name}
              </p>
              <p className="nb-mono mt-1 text-[11px] font-bold uppercase tracking-wide">
                {bestSubject?.percentage}% attendance
              </p>
            </div>

            <div className="nb-card nb-lift !bg-danger p-6 text-white">
              <div className="flex items-center justify-between gap-3">
                <span className="nb-mono text-[11px] font-bold uppercase tracking-[0.12em]">
                  Needs improvement
                </span>
                <span className="nb-tile h-10 w-10 text-sm">
                  <FaExclamationTriangle />
                </span>
              </div>
              <p className="mt-3 truncate text-[21px] font-black leading-tight">
                {worstSubject?.name}
              </p>
              <p className="nb-mono mt-1 text-[11px] font-bold uppercase tracking-wide">
                {worstSubject?.percentage}% attendance
              </p>
            </div>
          </section>

          <section className="nb-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="nb-h2 text-[21px]">Subject-wise attendance</h2>
                <p className="mt-1 text-[13px] text-muted">
                  Tracking {subjectStats.length} subjects from your latest upload
                </p>
              </div>
              <span className="nb-badge nb-badge-primary">
                {subjectStats.length} subjects
              </span>
            </div>

            <div className="mt-6 space-y-5">
              {subjectStats
                .slice()
                .sort((a, b) => b.percentage - a.percentage)
                .map((subject) => {
                  const safe = subject.percentage >= 75;
                  return (
                    <div key={subject.name}>
                      <div className="mb-2 flex items-center justify-between gap-3 text-[13px]">
                        <span className="font-bold text-ink">
                          {subject.name}
                        </span>
                        <span
                          className={`nb-badge ${
                            safe ? "nb-badge-success" : "nb-badge-danger"
                          }`}
                        >
                          {subject.percentage}%
                        </span>
                      </div>
                      <div className="nb-progress">
                        <span
                          className={safe ? "" : "is-danger"}
                          style={{
                            width: `${Math.min(subject.percentage, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default Profile;
