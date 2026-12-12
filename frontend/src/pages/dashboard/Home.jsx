import React from "react";
import { Link } from "react-router-dom";
import Marquee from "react-fast-marquee";
import {
  FaClipboardCheck,
  FaVideo,
  FaTasks,
  FaArrowRight,
  FaBullhorn,
  FaChartLine,
  FaBookOpen,
  FaExclamationTriangle,
} from "react-icons/fa";
import attendance from "../../assets/attendance.jpg";
import startLearning from "../../assets/startLearning.jpg";
import assignments from "../../assets/assignments.jpg";
import { useUser } from "../../context/UserContext";
import { useAttendance } from "../../context/AttendanceContext";
import { announcements } from "../../data/announcements";

const Home = () => {
  const { user } = useUser();
  const { attendanceData } = useAttendance();

  const subjects = Object.entries(attendanceData).filter(
    ([name]) => name !== ""
  );

  const totals = subjects.reduce(
    (acc, [, data]) => {
      acc.present += data.present;
      acc.total += data.total;
      return acc;
    },
    { present: 0, total: 0 }
  );

  const overall =
    totals.total > 0 ? ((totals.present / totals.total) * 100).toFixed(1) : null;

  const belowThreshold = subjects.filter(([, data]) => {
    const pct = data.total > 0 ? (data.present / data.total) * 100 : 0;
    return pct < 75;
  }).length;

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const features = [
    {
      to: "/attendance",
      title: "Attendance",
      description:
        "Upload your institution's PDF report and instantly see subject-wise percentages and shortage warnings.",
      image: attendance,
      icon: FaClipboardCheck,
      tile: "nb-tile-primary",
      num: "01",
    },
    {
      to: "/learning/lectures",
      title: "Lectures",
      description:
        "Curated YouTube playlists for 7 subjects with chapter and subtopic navigation and an embedded player.",
      image: startLearning,
      icon: FaVideo,
      tile: "nb-tile-secondary",
      num: "02",
    },
    {
      to: "/learning/assignments",
      title: "Assignments",
      description:
        "Create assignments, track due dates, mark submissions and never miss an important deadline again.",
      image: assignments,
      icon: FaTasks,
      tile: "nb-tile-success",
      num: "03",
    },
  ];

  return (
    <div className="space-y-8">
      <section className="nb-card nb-hero !bg-primary p-6 sm:p-10">
        <div className="relative z-10 max-w-2xl">
          <span className="nb-badge nb-badge-secondary">{today}</span>
          <h1 className="nb-display mt-4 text-on-primary">
            Hello, {user?.username || "Student"} 👋
          </h1>
          <p className="mt-3 max-w-xl text-[15px] font-medium leading-relaxed text-on-primary">
            Welcome back to EduDash. Attendance, deadlines and lectures — one
            loud, clear view of your semester.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/attendance" className="nb-btn nb-btn-ink">
              Check attendance
              <FaArrowRight className="h-3 w-3" />
            </Link>
            <Link to="/learning/lectures" className="nb-btn nb-btn-secondary">
              Start learning
              <FaArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-3">
        <div className="nb-card nb-lift nb-solid-secondary p-6 text-white">
          <div className="flex items-start justify-between gap-3">
            <span className="nb-mono text-[11px] font-bold uppercase leading-relaxed tracking-[0.12em] text-white/80">
              Overall attendance
            </span>
            <span className="nb-tile nb-tile-primary h-10 w-10 text-sm">
              <FaChartLine />
            </span>
          </div>
          <p className="mt-4 text-[35px] font-black leading-none">
            {overall !== null ? `${overall}%` : "—"}
          </p>
          <p className="mt-2 text-[13px] font-medium text-white/75">
            {overall !== null
              ? "Across all uploaded subjects"
              : "Upload a report to see this"}
          </p>
        </div>

        <div className="nb-card nb-lift !bg-primary p-6 text-on-primary">
          <div className="flex items-start justify-between gap-3">
            <span className="nb-mono text-[11px] font-bold uppercase leading-relaxed tracking-[0.12em]">
              Subjects tracked
            </span>
            <span className="nb-tile nb-tile-ink h-10 w-10 text-sm">
              <FaBookOpen />
            </span>
          </div>
          <p className="mt-4 text-[35px] font-black leading-none">
            {subjects.length}
          </p>
          <p className="mt-2 text-[13px] font-medium">
            Subjects in your latest upload
          </p>
        </div>

        <div className="nb-card nb-lift p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="nb-mono text-[11px] font-bold uppercase leading-relaxed tracking-[0.12em] text-muted">
              Below 75%
            </span>
            <span
              className={`nb-tile h-10 w-10 text-sm ${
                belowThreshold > 0 ? "nb-tile-danger" : "nb-tile-success"
              }`}
            >
              <FaExclamationTriangle />
            </span>
          </div>
          <p
            className={`mt-4 text-[35px] font-black leading-none ${
              belowThreshold > 0 ? "nb-text-danger" : "nb-text-success"
            }`}
          >
            {belowThreshold}
          </p>
          <p className="mt-2 text-[13px] font-medium text-muted">
            Subjects needing attention
          </p>
        </div>
      </section>

      <section className="nb-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="nb-tile nb-tile-primary h-11 w-11 text-base">
              <FaBullhorn />
            </span>
            <div>
              <h2 className="nb-h2 text-[21px]">Announcements</h2>
              <p className="nb-kicker mt-0.5">Campus &amp; course updates</p>
            </div>
          </div>
          <span className="nb-badge nb-badge-primary">Live feed</span>
        </div>

        <div className="mt-5 border-t-[3px] border-line pt-5">
          <Marquee speed={40} gradient={false} pauseOnHover className="py-1">
            {announcements.map((item, index) => (
              <div
                key={index}
                className="mr-4 flex max-w-xl items-center gap-3 rounded-brutal-sm border-[3px] border-line bg-surface-2 px-4 py-2.5 shadow-brutal-sm"
              >
                <span
                  className={`h-3 w-3 shrink-0 border-2 border-line ${item.tone}`}
                />
                <span className="text-[13px] font-semibold text-ink">
                  {item.text}
                </span>
              </div>
            ))}
          </Marquee>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="nb-kicker">Continue</p>
            <h2 className="nb-h2 mt-1 text-[21px]">Jump back in</h2>
          </div>
          <span className="nb-badge">3 tools</span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Link
                key={feature.to}
                to={feature.to}
                className="nb-card nb-lift group flex flex-col overflow-hidden"
              >
                <div className="relative h-40 overflow-hidden border-b-[3px] border-line">
                  <img
                    src={feature.image}
                    alt={feature.title}
                    className="h-full w-full object-cover saturate-[1.15] contrast-[1.05] transition duration-500 group-hover:scale-105"
                  />
                  <span
                    className={`nb-tile absolute left-4 top-4 h-11 w-11 text-lg ${feature.tile}`}
                  >
                    <Icon />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="nb-h3 text-[21px]">{feature.title}</h3>
                    <span className="nb-mono text-[11px] font-bold text-muted">
                      /{feature.num}
                    </span>
                  </div>
                  <p className="mt-2 flex-1 text-[13px] leading-relaxed text-muted">
                    {feature.description}
                  </p>
                  <span className="nb-mono mt-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-secondary">
                    Open
                    <FaArrowRight className="h-3 w-3 transition group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default Home;
