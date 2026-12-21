import { el, loading } from "../common.js";
const TIME_ZONE = "Asia/Dhaka";
function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
function getDhakaTime() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );

  return {
    day: values.weekday,
    minutes: Number(values.hour) * 60 + Number(values.minute),
    display: `${values.hour}:${values.minute}`,
  };
}
function getClassStatus(session, selectedDay, now, nextClassId) {
  if (selectedDay !== now.day) {
    return { label: "Scheduled", type: "scheduled" };
  }

  const start = timeToMinutes(session.startTime);
  const end = timeToMinutes(session.endTime);

  if (now.minutes >= start && now.minutes < end) {
    return { label: "Ongoing", type: "ongoing" };
  }

  if (now.minutes >= end) {
    return { label: "Completed", type: "completed" };
  }

  if (session.id === nextClassId) {
    return { label: "Next Class", type: "next" };
  }

  return { label: "Upcoming", type: "upcoming" };
}

export function createRoutineView() {
  const root = el("section", {
    class: "routine-module",
  });

  root.append(loading("Loading academic routine..."));

  let routineData = null;
  let selectedDay = null;
  let refreshTimer = null;
  let destroyed = false;
  const controller = new AbortController();
  function render() {
    if (!routineData || destroyed) return;

    const routine = routineData.routine;
    const now = getDhakaTime();

    const sessions = routineData.classSessions
      .filter((item) => item.day === selectedDay)
      .sort((a, b) =>
        a.startTime.localeCompare(b.startTime)
      );

    const blocks = routineData.nonClassBlocks.filter(
      (item) => item.day === selectedDay
    );

    const entries = [...sessions, ...blocks].sort(
      (a, b) => a.startTime.localeCompare(b.startTime)
    );

    const upcomingSessions = sessions.filter(
      (session) =>
        now.minutes < timeToMinutes(session.startTime)
    );

    const nextClassId =
      selectedDay === now.day
        ? upcomingSessions[0]?.id
        : null;
    const header = el(
      "header",
      { class: "routine-header" },
      el("p", { class: "stamp" }, routine.institution),
      el("h2", {}, "Weekly Class Routine"),
      el(
        "p",
        { class: "muted small" },
        `${routine.title} · ${routine.termLabel} · ${routine.routineVersion}`
      )
    );
    const summary = el(
      "div",
      { class: "routine-summary" },

      el(
        "div",
        { class: "routine-stat" },
        el("strong", {}, routineData.summary.classSessionCount),
        el("span", {}, "Weekly Classes")
      ),

      el(
        "div",
        { class: "routine-stat" },
        el("strong", {}, routineData.summary.facultyCount),
        el("span", {}, "Faculty Members")
      ),

      el(
        "div",
        { class: "routine-stat" },
        el("strong", {}, routineData.summary.workingDayCount),
        el("span", {}, "Working Days")
      )
    );
    const dayNavigation = el(
      "nav",
      {
        class: "routine-days",
        "aria-label": "Select routine day",
      },

      ...routine.activeDays.map((day) =>
        el(
          "button",
          {
            type: "button",
            class:
              "routine-day-btn" +
              (selectedDay === day ? " active" : ""),
            "aria-pressed": String(selectedDay === day),
            onclick: () => {
              selectedDay = day;
              render();
            },
          },
          day
        )
      )
    );
    const cards = entries.map((entry) => {
      if (entry.classType) {
        const status = getClassStatus(
          entry,
          selectedDay,
          now,
          nextClassId
        );

        const type = entry.classType.toLowerCase();

        const room = entry.roomName
          ? `${entry.roomCode} · ${entry.roomName}`
          : entry.roomCode;

        return el(
          "article",
          {
            class: `routine-entry routine-${type}`,
          },

          el(
            "div",
            { class: "routine-time" },
            el("strong", {}, entry.startTime),
            el("span", {}, entry.endTime)
          ),

          el(
            "div",
            { class: "routine-content" },

            el(
              "div",
              { class: "routine-card-heading" },
              el("h3", {}, entry.displayName),
              el(
                "span",
                { class: `routine-status status-${status.type}` },
                status.label
              )
            ),

            el(
              "div",
              { class: "routine-meta" },
              el("span", {}, entry.classType),
              el("span", {}, `${entry.facultyName} (${entry.facultyCode})`),
              el("span", {}, room)
            )
          )
        );
      }

      return el(
        "article",
        {
          class: "routine-entry routine-block",
        },

        el(
          "div",
          { class: "routine-time" },
          el("strong", {}, entry.startTime),
          el("span", {}, entry.endTime)
        ),

        el(
          "div",
          { class: "routine-content" },
          el("h3", {}, entry.label),
          el(
            "span",
            { class: "routine-status status-block" },
            entry.blockType === "Break"
              ? "Break"
              : "Non-class period"
          )
        )
      );
    });
    const timetable = el(
      "div",
      { class: "routine-list" },
      ...(cards.length
        ? cards
        : [
            el(
              "div",
              { class: "empty" },
              el("p", { class: "empty-title" }, "No scheduled activities"),
              el(
                "p",
                { class: "empty-hint" },
                "No routine information is available for this day."
              )
            ),
          ])
    );
    const footer = el(
      "p",
      { class: "muted small routine-footer" },
      `All times follow ${TIME_ZONE}. Current Bangladesh time: ${now.display}`
    );
    root.replaceChildren(
      header,
      summary,
      dayNavigation,
      timetable,
      footer
    );
  }
  async function loadRoutine() {
    try {
      const url = new URL(
        "../data/unimesh-routine.json",
        import.meta.url
      );

      const response = await fetch(url, {
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(
          `Unable to load routine data. HTTP ${response.status}`
        );
      }

      const data = await response.json();
      if (destroyed) return;

      if (
        !data.routine ||
        !Array.isArray(data.routine.activeDays) ||
        data.routine.activeDays.length === 0 ||
        !data.summary ||
        !Array.isArray(data.classSessions) ||
        !Array.isArray(data.nonClassBlocks)
      ) {
        throw new Error("Invalid routine data structure.");
      }
      routineData = data;
      const currentDay = getDhakaTime().day;

      selectedDay = data.routine.activeDays.includes(currentDay)
        ? currentDay
        : data.routine.activeDays[0];
      render();
      refreshTimer = setInterval(render, 30000);
    } catch (error) {
      if (destroyed || error.name === "AbortError") {
        return;
      }

      console.error("Routine loading failed:", error);

      root.replaceChildren(
        el(
          "div",
          { class: "empty failed" },
          el("p", { class: "empty-title" }, "Unable to load routine"),
          el("p", { class: "empty-hint" }, error.message)
        )
      );
    }
  }

  loadRoutine();

  return {
    element: root,

    destroy() {
      destroyed = true;
      controller.abort();
      if (refreshTimer !== null) {
        clearInterval(refreshTimer);
        refreshTimer = null;
      }
    },
  };
}
