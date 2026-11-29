export const BASE_URL = "http://localhost:3100";
export const MARKER_SLUG = "e2e-marker-tee";

export const STAFF = {
  owner: {
    email: "owner@e2e.test",
    name: "Olu Owner",
    role: "owner" as const,
    password: "owner-Password-123",
  },
  manager: {
    email: "manager@e2e.test",
    name: "Mo Manager",
    role: "manager" as const,
    password: "manager-Password-123",
  },
};
