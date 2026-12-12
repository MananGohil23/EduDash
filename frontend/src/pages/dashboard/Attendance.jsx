import React, { useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  FaCloudUploadAlt,
  FaFilePdf,
  FaTimes,
  FaCheckCircle,
  FaExclamationTriangle,
  FaSpinner,
  FaInfoCircle,
} from "react-icons/fa";
import { useAttendance } from "../../context/AttendanceContext";
import { getMissable, formatMissable } from "../../utils/attendance";

const Attendance = () => {
  const { attendanceData, setAttendanceData } = useAttendance();

  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const subjects = useMemo(
    () =>
      Object.entries(attendanceData)
        .filter(([subject]) => subject !== "")
        .sort((a, b) => b[1].percentage - a[1].percentage),
    [attendanceData]
  );

  const overall = useMemo(
    () =>
      subjects.reduce(
        (acc, [, data]) => {
          acc.present += data.present;
          acc.absent += data.absent;
          acc.total += data.total;
          return acc;
        },
        { present: 0, absent: 0, total: 0 }
      ),
    [subjects]
  );

  const overallPercentage =
    overall.total > 0
      ? Number(((overall.present / overall.total) * 100).toFixed(2))
      : 0;

  const overallMiss = getMissable(overall.present, overall.total);

  const hasData = subjects.length > 0;
  const isSafe = overallPercentage >= 75;

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    setError("");
    setSuccess(false);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("attendanceFile", file);

      const res = await axios.post(
        "https://edudash-hyka.onrender.com/api/attendance/upload",
        formData,
        {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("token")}`,
          },
        }
      );

      const parsed = res.data || {};
      const validSubjects = Object.keys(parsed).filter(
        (name) => name.trim() !== ""
      );

      if (validSubjects.length === 0) {
        setError(
          "No subjects were found in this PDF. Please upload your institution's Detailed Attendance report."
        );
        return;
      }

      setAttendanceData(parsed);
      setSuccess(true);
    } catch (err) {
      console.log(err);
      setError(
        err.response?.data?.message ||
          "Failed to parse the attendance PDF. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf") {
      setError("Please upload a PDF file.");
      return;
    }

    setError("");
    setSuccess(false);
    setFile(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => setDragActive(false);

  return (
    <div className="space-y-8">
      <section className="nb-card overflow-hidden">
        <div className="flex items-start gap-4 border-b-[3px] border-line bg-surface-2 p-6 sm:p-8">
          <span className="nb-tile nb-tile-primary h-12 w-12 text-lg">
            <FaCloudUploadAlt />
          </span>
          <div>
            <h2 className="nb-h2 text-[21px]">Upload attendance report</h2>
            <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
              Provide the Detailed Attendance PDF issued by your institution for
              accurate subject-wise analytics.
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <input
            type="file"
            accept=".pdf"
            ref={fileInputRef}
            className="hidden"
            aria-label="Attendance PDF file"
            onChange={(e) => handleFile(e.target.files[0])}
          />

          <div
            onClick={() => fileInputRef.current.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            role="button"
            tabIndex={0}
            onKeyDown={(e) =>
              (e.key === "Enter" || e.key === " ") && fileInputRef.current.click()
            }
            className={`nb-dropzone flex cursor-pointer flex-col items-center justify-center px-6 py-12 text-center sm:py-16 ${
              dragActive ? "is-active" : ""
            }`}
          >
            <span className="nb-tile h-16 w-16 text-2xl">
              <FaCloudUploadAlt />
            </span>
            <p className="nb-dropzone-title mt-5 text-[15px] font-extrabold text-ink">
              Drag &amp; drop your PDF here, or{" "}
              <span className="nb-link">browse files</span>
            </p>
            <p className="nb-dropzone-copy mt-2 max-w-md text-[13px] font-medium text-muted">
              Only PDF files are accepted. Upload the Detailed Attendance Sheet
              provided by your institution.
            </p>
          </div>

          {file && (
            <div className="nb-panel mt-5 flex items-center gap-3 bg-card p-3 shadow-brutal-sm">
              <span className="nb-tile nb-tile-danger h-10 w-10">
                <FaFilePdf />
              </span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">
                {file.name}
              </span>
              <button
                onClick={() => {
                  setFile(null);
                  setSuccess(false);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="nb-btn nb-btn-icon nb-btn-sm"
                aria-label="Remove file"
              >
                <FaTimes className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {error && (
            <div className="nb-alert nb-alert-error mt-5">
              <FaExclamationTriangle className="shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="nb-alert nb-alert-success mt-5">
              <FaCheckCircle className="shrink-0" />
              Attendance parsed successfully.
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={loading}
            className="nb-btn nb-btn-primary mt-6 w-full sm:w-auto"
          >
            {loading ? (
              <>
                <FaSpinner className="animate-spin" />
                Analysing…
              </>
            ) : (
              "Calculate attendance"
            )}
          </button>
        </div>
      </section>

      {hasData && (
        <section className="space-y-6">
          <div
            className={`nb-card nb-hero p-6 sm:p-8 ${
              isSafe ? "!bg-primary" : "!bg-danger"
            }`}
          >
            <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="nb-badge nb-badge-secondary">Overall</span>
                  <span
                    className={`nb-badge ${
                      isSafe ? "nb-badge-success" : "bg-card"
                    }`}
                  >
                    {isSafe ? "On track" : "Below 75%"}
                  </span>
                </div>
                <p
                  className={`mt-4 text-[35px] font-black leading-none ${
                    isSafe ? "text-on-primary" : "text-white"
                  }`}
                >
                  {overallPercentage}%
                </p>
                <p
                  className={`mt-2 max-w-md text-[13px] font-medium leading-relaxed ${
                    isSafe ? "text-on-primary" : "text-white"
                  }`}
                >
                  {isSafe
                    ? "Great job — you are comfortably above the 75% requirement."
                    : "Warning: your overall attendance is below the 75% requirement."}
                </p>
                <p className="nb-badge mt-4 bg-card">
                  {formatMissable(overallMiss)}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Present", value: overall.present },
                  { label: "Absent", value: overall.absent },
                  { label: "Total", value: overall.total },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-brutal-sm border-[3px] border-line bg-card px-4 py-3 text-center shadow-brutal-sm"
                  >
                    <p className="text-[21px] font-black leading-none text-ink">
                      {stat.value}
                    </p>
                    <p className="nb-mono mt-1.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="nb-h2 text-[21px]">Subject-wise breakdown</h2>
              <span className="nb-badge">{subjects.length} subjects</span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map(([subject, data]) => {
                const safe = data.percentage >= 75;
                const miss = getMissable(data.present, data.total);
                return (
                  <div
                    key={subject}
                    className="nb-card nb-lift p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[15px] font-extrabold leading-snug text-ink">
                        {subject}
                      </h3>
                      <span
                        className={`nb-badge ${
                          safe ? "nb-badge-success" : "nb-badge-danger"
                        }`}
                      >
                        {data.percentage}%
                      </span>
                    </div>

                    <div className="nb-progress mt-4">
                      <span
                        className={safe ? "" : "is-danger"}
                        style={{ width: `${Math.min(data.percentage, 100)}%` }}
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {[
                        { label: "Present", value: data.present },
                        { label: "Absent", value: data.absent },
                        { label: "Total", value: data.total },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-brutal-sm border-2 border-line bg-surface-2 py-1.5 text-center"
                        >
                          <p className="text-[15px] font-black leading-none text-ink">
                            {stat.value}
                          </p>
                          <p className="nb-mono mt-1 text-[10px] font-bold uppercase tracking-wider text-muted">
                            {stat.label}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div
                      className={`nb-mono mt-3 rounded-brutal-sm border-2 border-line px-3 py-2 text-center text-[10px] font-bold uppercase tracking-wide ${
                        safe
                          ? "bg-surface-2 text-ink"
                          : "bg-danger text-white"
                      }`}
                    >
                      {formatMissable(miss)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {!hasData && !loading && (
        <div className="nb-note">
          <FaInfoCircle className="mt-0.5 shrink-0 text-secondary" />
          Upload a report above to see your overall attendance, subject-wise
          breakdown and shortage warnings.
        </div>
      )}
    </div>
  );
};

export default Attendance;
