import React from "react";
import { FaChevronDown, FaChevronUp, FaBookOpen } from "react-icons/fa";
import { useSubject } from "../../context/SubjectContext";
import { SUBJECTS } from "../../subjects/subjectData";
import SubjectLecturePage from "../../subjects/SubjectLecturePage";

const Lectures = () => {
  const {
    chapter,
    setChapter,
    selectedLecture,
    setSelectedLecture,
    setSubTopic,
    setButtonActive,
    setSubTopicSidebarActive,
    dropDown,
    setDropDown,
    chapterActive,
    setChapterActive,
  } = useSubject();

  const activeSubject = SUBJECTS.find((s) => s.id === selectedLecture);

  const selectSubject = (id) => {
    setSelectedLecture(id);

    if (selectedLecture !== id) {
      setChapter(null);
      setSubTopic(null);
      setButtonActive(null);
      setChapterActive(null);
    }

    setDropDown((current) => (current === id ? 0 : id));
  };

  const selectChapter = (index) => {
    setChapter(index + 1);
    setSubTopic(null);
    setButtonActive(null);
    setChapterActive(index + 1);
    setSubTopicSidebarActive(true);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[20rem_1fr] xl:items-start">
      <aside className="nb-card p-4 xl:sticky xl:top-24">
        <div className="flex items-center gap-2.5 px-1 pb-3 pt-1">
          <span className="nb-tile nb-tile-primary h-8 w-8 text-xs">
            <FaBookOpen />
          </span>
          <h2 className="nb-h3 text-[17px]">Subjects</h2>
          <span className="nb-badge ml-auto">{SUBJECTS.length}</span>
        </div>

        <div className="space-y-2">
          {SUBJECTS.map((subject) => {
            const selected = selectedLecture === subject.id;
            const expanded = dropDown === subject.id;

            return (
              <div
                key={subject.id}
                className={`overflow-hidden rounded-brutal border-[3px] border-line transition ${
                  selected ? "bg-primary shadow-brutal-sm" : "bg-card"
                }`}
              >
                <button
                  onClick={() => selectSubject(subject.id)}
                  className="flex w-full items-center gap-3 px-3 py-3 text-left"
                  aria-expanded={expanded}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-brutal-sm border-2 border-line text-[11px] font-black ${subject.accent}`}
                  >
                    {subject.code.slice(0, 3)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-extrabold text-ink">
                      {subject.name}
                    </span>
                    <span className="nb-mono block text-[10px] font-medium uppercase tracking-wide text-muted">
                      {subject.chapters.length} chapters
                    </span>
                  </span>
                  {expanded ? (
                    <FaChevronUp className="h-3 w-3 text-ink" />
                  ) : (
                    <FaChevronDown className="h-3 w-3 text-ink" />
                  )}
                </button>

                <div
                  className={`overflow-hidden border-line transition-all duration-300 ease-in-out ${
                    expanded
                      ? "max-h-96 border-t-2 opacity-100"
                      : "max-h-0 opacity-0"
                  }`}
                >
                  <div className="max-h-80 space-y-1 overflow-y-auto bg-card p-2">
                    {subject.chapters.map((title, index) => {
                      const active = chapterActive === index + 1;
                      return (
                        <button
                          key={index}
                          onClick={() => selectChapter(index)}
                          className={`nb-choice flex w-full items-start gap-2 px-3 py-2 text-left text-[12px] font-semibold ${
                            active ? "is-active" : ""
                          }`}
                        >
                          <span className="nb-mono mt-0.5 text-[10px] font-bold">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="leading-snug">{title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      <div className="min-w-0">
        {!activeSubject ? (
          <div className="nb-card flex flex-col items-center justify-center px-6 py-20 text-center">
            <span className="nb-tile nb-tile-primary h-16 w-16 text-3xl">
              <FaBookOpen />
            </span>
            <span className="nb-badge nb-badge-secondary mt-5">Start here</span>
            <h2 className="nb-h2 mt-3 text-[27px]">
              Select a subject to start learning
            </h2>
            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted">
              Choose a subject from the list, pick a chapter, then select a
              sub-topic to load the embedded lecture player.
            </p>
          </div>
        ) : (
          <SubjectLecturePage subject={activeSubject} />
        )}

        {activeSubject && !chapter && (
          <p className="nb-mono mt-4 text-center text-[10px] font-bold uppercase tracking-wider text-muted">
            Tip: open a subject&apos;s chapters and choose one to load its
            lectures.
          </p>
        )}
      </div>
    </div>
  );
};

export default Lectures;
