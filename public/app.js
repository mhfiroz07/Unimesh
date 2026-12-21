import {
  auth,
  db,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  collection,
  query,
  orderBy,
  onSnapshot
} from "./firebase.js";

import {
  googleButton,
  divider,
  forgotLink
} from "./auth-ui.js";

import {
  el,
  errMsg,
  dateOnly,
  classroomTable,
  noticeCard,
  taskCard,
  taskStatus,
  isClassTest,
  empty,
  tabs,
  loading,
  failed,
  labeled
} from "./common.js";

import { createRoutineView } from "./features/routine.js";

import {
  verifyUserRole,
  getDashboardPath
} from "./role-auth.js";


const root = document.getElementById("app");

let unsubs = [];
let selectedRole = "student";
let loginError = "";

const stop = () => {
  unsubs.forEach((u) => u());
  unsubs = [];
};


onAuthStateChanged(auth, async (user) => {
  stop();

  if (!user) {
    renderAuth("login");
    return;
  }

  try {
    const actualRole = await verifyUserRole(user, selectedRole);
    const path = getDashboardPath(actualRole);

    if (!path) {
      throw new Error("Dashboard not found for this role.");
    }

    if (actualRole === "student") {
      renderHub(user);
      return;
    }

    window.location.replace(path);

  } catch (err) {
    loginError = err.message || errMsg(err);
    await signOut(auth);
  }
});




function renderAuth(mode) {
  stop();

  if (mode === "register") {
    selectedRole = "student";
  }

  const msg = el("p", {
    class: "error",
    role: "alert"
  }, loginError);

  loginError = "";

  const note = el("p", {
    class: "ok small",
    role: "status"
  });

  const name = el("input", {
    autocomplete: "name",
    required: "",
    maxlength: "60"
  });

  const email = el("input", {
    type: "email",
    placeholder: "name@example.com",
    autocomplete: "email",
    required: ""
  });

  const pass = el("input", {
    type: "password",
    required: "",
    autocomplete: mode === "login"
      ? "current-password"
      : "new-password"
  });

  const btn = el("button", {
    class: "btn",
    type: "submit"
  }, mode === "login" ? "Log in" : "Create account");

  const role = el("select", {
    onchange: (e) => {
      selectedRole = e.target.value;
    }
  },
    el("option", { value: "student" }, "Student"),
    el("option", { value: "cr" }, "Class Representative (CR)"),
    el("option", { value: "admin" }, "Admin")
  );

  role.value = selectedRole;

  const form = el("form", {
    onsubmit: async (e) => {
      e.preventDefault();

      msg.textContent = "";
      note.textContent = "";
      btn.disabled = true;

      try {
        if (mode === "login") {
          await signInWithEmailAndPassword(
            auth,
            email.value.trim(),
            pass.value
          );

        } else {
          const { user } = await createUserWithEmailAndPassword(
            auth,
            email.value.trim(),
            pass.value
          );

          await updateProfile(user, {
            displayName: name.value.trim()
          });
        }

      } catch (err) {
        msg.textContent = errMsg(err);
        btn.disabled = false;
      }
    }
  },

    mode === "register"
      ? labeled("Full name", name)
      : labeled("Select role", role),

    labeled("Email", email),
    labeled("Password", pass, "At least 6 characters"),

    mode === "login"
      ? forgotLink(email, msg, note)
      : null,

    note,
    msg,
    btn
  );

  const seg = el(
    "div",
    { class: "seg" },

    ...[["login", "Log in"], ["register", "Create account"]]
      .map(([m, label]) =>
        el("button", {
          type: "button",
          class: "seg-btn" + (m === mode ? " active" : ""),
          "aria-pressed": String(m === mode),
          onclick: () => renderAuth(m)
        }, label)
      )
  );

  root.replaceChildren(
    el("main", { class: "auth" },

      el("div", { class: "auth-intro" },
        el("h1", {}, "Unimesh"),

        el("p", { class: "lead" },
          "Course details, class tests, tasks and notices for the class. The class representative keeps it current."
        )
      ),

      el("div", { class: "card" },
        seg,

        el("p", { class: "muted small" },
          mode === "login"
            ? "Select your assigned role before signing in."
            : "New accounts can register as Students only."
        ),

        googleButton(msg),
        divider(),
        form
      ),

      el("ul", { class: "auth-list" },

        ...[
          ["Classroom", "Teachers, contacts, office hours and Google Classroom codes."],
          ["Class tests", "Dates and syllabus."],
          ["Tasks", "Assignments, quizzes, labs and exams, with Google Calendar and .ics."],
          ["Notices", "Announcements from the CR."]
        ].map(([k, v]) =>
          el("li", {},
            el("b", {}, k),
            el("span", { class: "muted" }, v)
          )
        )
      )
    )
  );
}


function renderHub(user) {
  stop();

  const routineView = createRoutineView();

  unsubs.push(() => routineView.destroy());

  const last = {};

  const byline = el(
    "p",
    { class: "byline" },
    "Maintained by the CR"
  );

  const setByline = () => {
    const t = Math.max(0, ...Object.values(last));

    byline.textContent =
      "Maintained by the CR" +
      (t ? " · Last updated: " + dateOnly(new Date(t)) : "");
  };


  const sections = {
    routine: routineView.element,

    classroom: el("div", {},
      el("h2", {}, "Classroom"),
      el("div", {}, loading("Loading courses…"))
    ),

    classtests: el("div", {},
      el("h2", {}, "Class Tests"),
      el("div", { class: "list" }, loading("Loading class tests…"))
    ),

    tasks: el("div", {},
      el("h2", {}, "Tasks"),
      el("div", { class: "list" }, loading("Loading tasks…"))
    ),

    notices: el("div", {},
      el("h2", {}, "Notices"),
      el("div", { class: "list" }, loading("Loading notices…"))
    )
  };

  const box = (id) => sections[id].lastElementChild;

  const watch = (col, id, dir, draw) =>
    unsubs.push(
      onSnapshot(
        query(
          collection(db, col),
          orderBy(
            col === "tasks" ? "start" : "createdAt",
            dir
          )
        ),

        (s) => {
          const items = s.docs.map((d) => ({
            id: d.id,
            ...d.data()
          }));

          last[col] = Math.max(
            0,
            ...items.map(
              (i) => i.createdAt?.toMillis?.() || 0
            )
          );

          setByline();
          draw(items);
        },

        (err) => {
          [].concat(id).forEach((x) => {
            box(x).replaceChildren(failed(err));
          });
        }
      )
    );

  watch("courses", "classroom", "asc", (items) =>
    box("classroom").replaceChildren(
      items.length
        ? classroomTable(items)
        : empty(
            "No courses yet.",
            "The CR adds them from the admin panel."
          )
    )
  );



  let taskItems = [];

  const drawTasks = () => {
    const sorted = taskItems.slice().sort(
      (a, b) =>
        (taskStatus(a) === "done") -
        (taskStatus(b) === "done")
    );

    const fill = (id, list, none) =>
      box(id).replaceChildren(
        ...(list.length
          ? list.map((t) => taskCard(t))
          : [none])
      );

    fill(
      "classtests",
      sorted.filter(isClassTest),
      empty(
        "No class tests yet.",
        "New ones appear here as soon as the CR adds them."
      )
    );

    fill(
      "tasks",
      sorted.filter((t) => !isClassTest(t)),
      empty(
        "No tasks yet.",
        "Assignments, quizzes, labs and exams show up here."
      )
    );
  };

  watch("tasks", ["classtests", "tasks"], "asc", (items) => {
    taskItems = items;
    drawTasks();
  });

  const tick = setInterval(drawTasks, 30000);

  unsubs.push(() => clearInterval(tick));

  watch("notices", "notices", "desc", (items) =>
    box("notices").replaceChildren(
      ...(items.length
        ? items.map((n) => noticeCard(n))
        : [
            empty(
              "No notices yet.",
              "Announcements from the CR will be listed here."
            )
          ])
    )
  );
  const { bar, body } = tabs(

    [
      ["classroom", "Classroom"],
      ["routine", "Routine"],
      ["classtests", "Class Tests"],
      ["tasks", "Tasks"],
      ["notices", "Notices"]
    ],

    (id, b) => b.replaceChildren(sections[id])
  );
  root.replaceChildren(

    el("header", { class: "masthead" },

      el("div", { class: "wrap" },

        el("div", {},
          el("h1", {}, "Unimesh"),
          byline
        ),

        el("div", { class: "mast-actions" },

          el("span", { class: "who" },
            user.displayName || user.email
          ),

          el("button", {
            class: "btn ghost",
            onclick: () => signOut(auth)
          }, "Log out")
        )
      )
    ),

    el("main", { class: "wrap shell" },
      el("div", { class: "layout" },
        bar,
        body
      )
    ),

    el("footer", { class: "wrap foot" },
      "Times follow your device's time zone. Task status updates by itself as the time passes."
    )
  );
}
