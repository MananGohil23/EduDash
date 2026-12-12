import React, { useEffect, useState } from "react";
import {
  FaPlayCircle,
  FaListUl,
  FaTimes,
  FaSpinner,
  FaRegComment,
  FaRegFileAlt,
  FaExclamationTriangle,
} from "react-icons/fa";
import { useSubject } from "../context/SubjectContext";

const SubjectLecturePage = ({ subject }) => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [apiUnavailable, setApiUnavailable] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const {
    chapter,
    selectedLecture,
    subTopic,
    setSubTopic,
    buttonActive,
    setButtonActive,
    subTopicSidebarActive,
    setSubTopicSidebarActive,
  } = useSubject();

  const isActive = selectedLecture === subject.id;
  const apiKey = process.env.REACT_APP_YOUTUBE_API_KEY;
  const playlistId = chapter ? subject.playlists[chapter] : null;

  useEffect(() => {
    if (!isActive || !chapter || !playlistId) return;

    // Without an API key we can't list sub-topics, but the playlist itself can
    // still be embedded and played, so fall back to that instead of nothing.
    if (!apiKey) {
      setVideos([]);
      setApiUnavailable(true);
      setLoading(false);
      setError(
        "No YouTube API key configured — playing the full chapter playlist instead."
      );
      return;
    }

    let cancelled = false;

    const fetchVideos = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${playlistId}&key=${apiKey}`
        );

        const data = await response.json();

        if (cancelled) return;

        if (data.error) {
          setApiUnavailable(true);
          setVideos([]);
          setError(
            "Lecture list is temporarily unavailable — playing the full chapter playlist instead."
          );
          return;
        }

        setApiUnavailable(false);
        setVideos(
          (data.items || []).map((item) => ({
            title: item.snippet.title,
            videoId: item.snippet.resourceId.videoId,
          }))
        );
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setApiUnavailable(true);
          setVideos([]);
          setError(
            "Could not load the lecture list — playing the full chapter playlist instead."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchVideos();

    return () => {
      cancelled = true;
    };
  }, [chapter, isActive, subject, apiKey, playlistId]);

  useEffect(() => {
    setSubTopic(null);
    setButtonActive(null);
  }, [chapter, setSubTopic, setButtonActive]);

  if (!isActive) return null;

  const activeChapterTitle = chapter ? subject.chapters[chapter - 1] : null;
  const description = subject.descriptions[chapter ?? 0];
  const activeVideo = subTopic !== null ? videos[subTopic - 1] : null;
  const playlistFallback = apiUnavailable && playlistId && !activeVideo;

  const selectVideo = (index) => {
    setSubTopic(index + 1);
    setButtonActive(index + 1);
    setDrawerOpen(false);
  };

  const subtopicList = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between border-b-[3px] border-line bg-surface-2 px-4 py-3.5">
        <div className="flex items-center gap-2 text-ink">
          <FaListUl className="text-secondary" />
          <h3 className="nb-h3 text-[15px]">Sub-topics</h3>
        </div>
        <button
          onClick={() => {
            setSubTopicSidebarActive(false);
            setDrawerOpen(false);
          }}
          className="nb-btn nb-btn-icon nb-btn-sm xl:!hidden"
          aria-label="Close sub-topics"
        >
          <FaTimes className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => setSubTopicSidebarActive(false)}
          className="nb-btn nb-btn-icon nb-btn-sm !hidden xl:!inline-flex"
          aria-label="Collapse sub-topics"
        >
          <FaTimes className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {videos.length === 0 && !loading && (
          <p className="px-2 py-6 text-center text-[13px] font-medium text-muted">
            {apiUnavailable
              ? "Sub-topic list unavailable — playing the full chapter playlist."
              : "No sub-topics found for this chapter."}
          </p>
        )}

        {videos.map((video, index) => {
          const active = buttonActive === index + 1;
          return (
            <button
              key={index}
              onClick={() => selectVideo(index)}
              className={`nb-choice flex w-full items-start gap-3 p-3 text-left text-[12px] ${
                active ? "is-active" : ""
              }`}
            >
              <span
                className={`nb-mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-brutal-sm border-2 border-line text-[10px] font-bold ${
                  active ? "bg-card text-ink" : "bg-surface-2 text-muted"
                }`}
              >
                {index + 1}
              </span>
              <span className="font-semibold leading-snug">{video.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
      <div className="min-w-0 flex-1 space-y-5">
        <div
          className="relative aspect-video w-full overflow-hidden rounded-brutal border-[3px] border-line bg-[#101826] shadow-brutal"
          style={{ aspectRatio: "16 / 9" }}
        >
          {loading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
              <FaSpinner className="h-8 w-8 animate-spin text-primary" />
              <span className="nb-mono text-[11px] font-bold uppercase tracking-wider">
                Loading lecture…
              </span>
            </div>
          ) : activeVideo ? (
            <iframe
              key={activeVideo.videoId}
              className="absolute inset-0 h-full w-full"
              src={`https://www.youtube.com/embed/${activeVideo.videoId}`}
              title={activeVideo.title}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : playlistFallback ? (
            <iframe
              key={playlistId}
              className="absolute inset-0 h-full w-full"
              src={`https://www.youtube.com/embed/videoseries?list=${playlistId}`}
              title={`${subject.name} playlist`}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="nb-tile nb-tile-primary h-16 w-16 text-3xl">
                <FaPlayCircle />
              </span>
              <h3 className="mt-1 text-[21px] font-extrabold text-white">
                {chapter
                  ? "Pick a sub-topic to start watching"
                  : "Select a chapter to begin"}
              </h3>
              <p className="max-w-sm text-[13px] leading-relaxed text-white/70">
                {chapter
                  ? "Choose a lecture from the sub-topics list to load it here."
                  : `Choose one of the ${subject.name} chapters from the sidebar to load its lectures.`}
              </p>
              <button
                onClick={() => {
                  setSubTopicSidebarActive(true);
                  setDrawerOpen(true);
                }}
                className="nb-btn nb-btn-primary nb-btn-sm mt-2 xl:!hidden"
              >
                <FaListUl className="h-3 w-3" />
                Browse sub-topics
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="nb-alert nb-alert-warning">
            <FaExclamationTriangle className="shrink-0" />
            {error}
          </div>
        )}

        {chapter && (
          <div>
            <p className="nb-mono text-[10px] font-bold uppercase tracking-[0.12em] text-secondary">
              {subject.name} · Chapter {chapter}
            </p>
            <h2 className="nb-h2 mt-1 text-[21px] sm:text-[27px]">
              {activeVideo ? activeVideo.title : activeChapterTitle}
            </h2>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            onClick={() => setSubTopicSidebarActive(!subTopicSidebarActive)}
            className="nb-btn nb-btn-sm !hidden self-start xl:!inline-flex"
          >
            <FaListUl className="h-3 w-3" />
            {subTopicSidebarActive ? "Hide sub-topics" : "Show sub-topics"}
          </button>
        </div>

        <div className="nb-card p-6">
          <h3 className="nb-h3 text-[17px]">Description</h3>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">
            {description}
          </p>
        </div>

        <div className="nb-card p-6">
          <div className="flex items-center gap-2.5">
            <span className="nb-tile nb-tile-secondary h-9 w-9 text-sm">
              <FaRegFileAlt />
            </span>
            <h3 className="nb-h3 text-[17px]">Resources</h3>
          </div>
          <p className="mt-3 text-[13px] text-muted">
            Notes, references and downloadable material for this chapter will
            appear here soon.
          </p>
        </div>

        <div className="nb-card p-6">
          <div className="flex items-center gap-2.5">
            <span className="nb-tile nb-tile-primary h-9 w-9 text-sm">
              <FaRegComment />
            </span>
            <h3 className="nb-h3 text-[17px]">Comments</h3>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              aria-label="Add a comment"
              placeholder="Add a comment…"
              className="nb-input"
            />
            <button className="nb-btn nb-btn-primary">Post</button>
          </div>
        </div>
      </div>

      {subTopicSidebarActive && (
        <aside className="nb-card hidden h-[calc(100vh-8rem)] w-80 shrink-0 flex-col overflow-hidden xl:sticky xl:top-24 xl:flex">
          {subtopicList}
        </aside>
      )}

      <div
        className={`fixed inset-0 z-50 xl:hidden ${
          drawerOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!drawerOpen}
      >
        <div
          className={`nb-overlay absolute inset-0 transition-opacity ${
            drawerOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setDrawerOpen(false)}
        />
        <div
          className={`nb-drawer absolute inset-y-0 right-0 w-80 max-w-[85%] transition-transform duration-300 ${
            drawerOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {subtopicList}
        </div>
      </div>
    </div>
  );
};

export default SubjectLecturePage;
