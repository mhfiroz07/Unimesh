import {
  db,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "./firebase.js";
const VALID_ROLES = ["student", "cr", "admin"];
export async function getUserRole(uid) {
  if (!uid) {
    throw new Error("User UID is required.");
  }
  const userSnap = await getDoc(doc(db, "users", uid));
  if (userSnap.exists()) {
    const role = userSnap.data().role;
    if (!VALID_ROLES.includes(role)) {
      throw new Error("Invalid user role configuration.");
    }
    return role;
  }
  const adminSnap = await getDoc(doc(db, "admins", uid));
  if (adminSnap.exists()) {
    return "admin";
  }
  return null;
}
export async function verifyUserRole(user, selectedRole) {
  if (!user?.uid) {
    throw new Error("No authenticated user found.");
  }
  if (!VALID_ROLES.includes(selectedRole)) {
    throw new Error("Please select a valid role.");
  }
  let actualRole = await getUserRole(user.uid);
  if (!actualRole) {
    if (selectedRole !== "student") {
      throw new Error(
        "This account has no assigned role. Contact an Admin."
      );
    }
    await setDoc(doc(db, "users", user.uid), {
      role: "student",
      name: user.displayName || "",
      email: user.email || "",
      createdAt: serverTimestamp(),
    });
    actualRole = "student";
  }
  if (actualRole !== selectedRole) {
    throw new Error(
      `Role mismatch. This account is registered as ${actualRole.toUpperCase()}.`
    );
  }
  return actualRole;
}
export function getDashboardPath(role) {
  const paths = {
    student: "/",
    cr: "/cr.html",
    admin: "/admin.html",
  };
  return paths[role] || null;
}
