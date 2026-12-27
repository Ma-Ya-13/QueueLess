const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export const apiRequest = async (endpoint, options = {}) => {

  const response = await fetch(`${API_URL}${endpoint}`, {

    ...options,

    credentials: "include",

    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },

  });

  const data = await response.json();

  if (!response.ok) {

    if (
      response.status === 401 &&
      !endpoint.endsWith("/me") &&
      !endpoint.endsWith("/login")
    ) {
      location.reload();
    }

    throw new Error(
      data.message || "Something went wrong"
    );

  }

  return data;
};