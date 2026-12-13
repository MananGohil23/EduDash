import React, { useEffect, useState } from "react";
import {
  FaClipboardList,
  FaCheckCircle,
  FaExclamationTriangle,
  FaCalendarAlt,
  FaPlus,
  FaSpinner,
  FaInfoCircle,
  FaTrash,
} from "react-icons/fa";
import {
  getAssignments,
  createAssignment,
  submitAssignment,
  deleteAssignment,
} from "../../services/assignmentService";

const emptyForm = { title: "", subject: "", description: "", dueDate: "" };

const Assignments = () => {
  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadAssignments = async () => {
    try {
      setError("");
      const data = await getAssignments();
      setAssignments(data);
    } catch (err) {
      console.log(err);
      setError("Could not load your assignments. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, []);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();

    if (!form.title || !form.subject || !form.description || !form.dueDate) {
      setError("Please fill in every field before adding an assignment.");
      return;
    }

    setError("");
    setCreating(true);

    try {
      await createAssignment(form);
      setForm(emptyForm);
      await loadAssignments();
    } catch (err) {
      console.log(err);
      setError("Could not create the assignment. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleSubmitAssignment = async (id) => {
    try {
      await submitAssignment(id);
      await loadAssignments();
    } catch (err) {
      console.log(err);
      setError("Could not update the assignment. Please try again.");
    }
  };

  const handleDeleteAssignment = async (id) => {
    setDeleteError("");
    setDeletingId(id);

    try {
      await deleteAssignment(id);
      setConfirmDeleteId(null);
      await loadAssignments();
    } catch (err) {
      console.log(err);
      setDeleteError("Could not delete the assignment. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const submittedCount = assignments.filter((a) => a.status === "Submitted").length;
  const overdueCount = assignments.filter(
    (a) => a.status === "Pending" && new Date(a.dueDate) < new Date()
  ).length;

  const stats = [
    {
      label: "Total",
      value: assignments.length,
      icon: FaClipboardList,
      tone: "!bg-primary text-on-primary",
      on: "text-on-primary",
    },
    {
      label: "Submitted",
      value: submittedCount,
      icon: FaCheckCircle,
      tone: "!bg-success",
      on: "text-[#0B1B10]",
    },
    {
      label: "Overdue",
      value: overdueCount,
      icon: FaExclamationTriangle,
      tone: "!bg-danger",
      on: "text-white",
    },
  ];

  return (
    <div className="space-y-8">
      <section className="grid gap-5 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`nb-card nb-lift flex items-center gap-4 p-5 ${stat.tone} ${stat.on}`}
            >
              <span className="nb-tile h-12 w-12 text-lg text-ink">
                <Icon />
              </span>
              <div>
                <p className="text-[27px] font-black leading-none">
                  {stat.value}
                </p>
                <p className="nb-mono mt-1.5 text-[10px] font-bold uppercase tracking-[0.12em]">
                  {stat.label}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="nb-card overflow-hidden">
        <div className="flex items-start gap-4 border-b-[3px] border-line bg-surface-2 p-6 sm:p-8">
          <span className="nb-tile nb-tile-primary h-11 w-11 text-base">
            <FaPlus />
          </span>
          <div>
            <h2 className="nb-h2 text-[21px]">Add an assignment</h2>
            <p className="mt-1 text-[13px] text-muted">
              Keep track of your coursework and due dates.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="space-y-4 p-6 sm:p-8">
          {error && (
            <div className="nb-alert nb-alert-error">
              <FaExclamationTriangle className="shrink-0" />
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="assignment-title" className="nb-label mb-1.5">
                Assignment title
              </label>
              <input
                id="assignment-title"
                placeholder="e.g. Database normalization report"
                value={form.title}
                onChange={update("title")}
                className="nb-input"
              />
            </div>
            <div>
              <label htmlFor="assignment-subject" className="nb-label mb-1.5">
                Subject
              </label>
              <input
                id="assignment-subject"
                placeholder="e.g. DBMS"
                value={form.subject}
                onChange={update("subject")}
                className="nb-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="assignment-description" className="nb-label mb-1.5">
              Description
            </label>
            <textarea
              id="assignment-description"
              placeholder="What needs to be done?"
              rows={3}
              value={form.description}
              onChange={update("description")}
              className="nb-input resize-none"
            />
          </div>

          <div className="sm:max-w-xs">
            <label htmlFor="assignment-due" className="nb-label mb-1.5">
              Due date
            </label>
            <input
              id="assignment-due"
              type="date"
              value={form.dueDate}
              onChange={update("dueDate")}
              className="nb-input"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="nb-btn nb-btn-primary"
          >
            {creating ? (
              <>
                <FaSpinner className="animate-spin" /> Adding…
              </>
            ) : (
              <>
                <FaPlus className="h-3.5 w-3.5" /> Add assignment
              </>
            )}
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="nb-h2 text-[21px]">Your assignments</h2>
          <span className="nb-badge">{assignments.length} total</span>
        </div>

        {deleteError && (
          <div className="nb-alert nb-alert-error">
            <FaExclamationTriangle className="shrink-0" />
            {deleteError}
          </div>
        )}

        {loading && (
          <div className="nb-card flex items-center justify-center gap-3 p-10 text-[13px] font-bold text-muted">
            <FaSpinner className="animate-spin" /> Loading assignments…
          </div>
        )}

        {!loading && assignments.length === 0 && (
          <div className="nb-note">
            <FaInfoCircle className="mt-0.5 shrink-0 text-secondary" />
            No assignments yet. Add your first one above to start tracking
            deadlines.
          </div>
        )}

        {!loading &&
          assignments.map((assignment) => {
            const overdue =
              assignment.status !== "Submitted" &&
              new Date(assignment.dueDate) < new Date();

            const badge = overdue
              ? { label: "Overdue", cls: "nb-badge-danger" }
              : assignment.status === "Submitted"
              ? { label: "Submitted", cls: "nb-badge-success" }
              : { label: "Pending", cls: "nb-badge-warning" };

            return (
              <div key={assignment._id} className="nb-card nb-lift p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[21px] font-extrabold leading-tight text-ink">
                      {assignment.title}
                    </h3>
                    <span className="nb-badge nb-badge-secondary mt-2">
                      {assignment.subject}
                    </span>
                  </div>
                  <span className={`nb-badge ${badge.cls}`}>{badge.label}</span>
                </div>

                <p className="mt-4 text-[13px] leading-relaxed text-muted">
                  {assignment.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t-[3px] border-line pt-4">
                  <span className="nb-mono inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-ink">
                    <FaCalendarAlt />
                    Due{" "}
                    {new Date(assignment.dueDate).toLocaleDateString(undefined, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {assignment.status === "Pending" && (
                      <button
                        onClick={() => handleSubmitAssignment(assignment._id)}
                        className="nb-btn nb-btn-ink nb-btn-sm"
                      >
                        <FaCheckCircle className="h-3 w-3" />
                        Mark submitted
                      </button>
                    )}

                    {confirmDeleteId === assignment._id ? (
                      <>
                        <button
                          onClick={() => handleDeleteAssignment(assignment._id)}
                          disabled={deletingId === assignment._id}
                          className="nb-btn nb-btn-danger nb-btn-sm"
                        >
                          {deletingId === assignment._id ? (
                            <>
                              <FaSpinner className="animate-spin" />
                              Deleting…
                            </>
                          ) : (
                            <>
                              <FaTrash className="h-3 w-3" />
                              Confirm delete
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={deletingId === assignment._id}
                          className="nb-btn nb-btn-sm"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(assignment._id)}
                        className="nb-btn nb-btn-delete nb-btn-sm"
                        aria-label={`Delete ${assignment.title}`}
                      >
                        <FaTrash className="h-3 w-3" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
      </section>
    </div>
  );
};

export default Assignments;
