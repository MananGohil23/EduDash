// Root URL of the EduDash API. Defaults to the deployed Render backend.
// Set REACT_APP_API_URL in frontend/.env to point at a local backend while
// developing, e.g. REACT_APP_API_URL=http://localhost:5000/api
export const API_ROOT = (
  process.env.REACT_APP_API_URL || "https://edudash-hyka.onrender.com/api"
).replace(/\/+$/, "");

export const authHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem("token")}`,
});
