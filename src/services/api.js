/*
 * ==========================================
 * API BASE URL
 * ==========================================
 */

export const API_BASE_URL = (
  process.env.REACT_APP_API_URL ||
  "http://localhost:5000/api"
).replace(/\/$/, "");


/*
 * ==========================================
 * COMMON REQUEST HELPER
 * ==========================================
 */

export async function apiRequest(endpoint, options = {}) {
  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      credentials: "include",

      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },

      ...options,
    }
  );

  let data = {};

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const error = new Error(
      data?.message ||
        `Request failed with status ${response.status}.`
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

const wait = (milliseconds) => new Promise((resolve) => {
  window.setTimeout(resolve, milliseconds);
});

export async function fetchPdfWithRetry(url, options = {}, maxAttempts = 3) {
  let response;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    response = await fetch(url, options);

    if (response.status !== 503 || attempt === maxAttempts) {
      return response;
    }

    const retryAfterSeconds = Number(response.headers.get("Retry-After"));
    const baseDelay = Number.isFinite(retryAfterSeconds)
      ? retryAfterSeconds * 1000
      : 1000;
    const jitter = 250 + Math.floor(Math.random() * 501);

    await wait(Math.min(baseDelay + jitter, 6000));
  }

  return response;
}


/*
 * ==========================================
 * AUTH API
 * ==========================================
 */

export const authApi = {
  me: async () => {
    return apiRequest("/auth/me", {
      method: "GET",
    });
  },

  login: async (credentials) => {
    return apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  },

  logout: async () => {
    return apiRequest("/auth/logout", {
      method: "POST",
    });
  },

  registerStudent: async (studentData) => {
    return apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(studentData),
    });
  },

  register: async (studentData) => {
    return apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(studentData),
    });
  },
};


/*
 * ==========================================
 * QUERY API
 * ==========================================
 */

export const queryApi = {
  create: async (queryData) => {
    return apiRequest("/queries", {
      method: "POST",
      body: JSON.stringify(queryData),
    });
  },

  mine: async () => {
    return apiRequest("/queries/my", {
      method: "GET",
    });
  },

  all: async () => {
    return apiRequest("/queries", {
      method: "GET",
    });
  },

  get: async (id) => {
    return apiRequest(`/queries/${id}`, {
      method: "GET",
    });
  },

  update: async (id, queryData) => {
    return apiRequest(`/queries/${id}`, {
      method: "PATCH",
      body: JSON.stringify(queryData),
    });
  },

  delete: async (id) => {
    return apiRequest(`/queries/${id}`, {
      method: "DELETE",
    });
  },
};


/*
 * ==========================================
 * COMPETITION API
 * ==========================================
 */

export const competitionApi = {
  all: async () => {
    return apiRequest("/competitions", {
      method: "GET",
    });
  },

  upcoming: async () => {
    return apiRequest("/competitions/upcoming", {
      method: "GET",
    });
  },

  get: async (id) => {
    return apiRequest(`/competitions/${id}`, {
      method: "GET",
    });
  },

  register: async (id) => {
    return apiRequest(`/competitions/${id}/register`, {
      method: "POST",
    });
  },
};


/*
 * ==========================================
 * REGISTRATION API
 * ==========================================
 */

export const registrationApi = {

  /*
   * STUDENT
   * CREATE REGISTRATION
   */

  create: async (registrationData) => {
    return apiRequest("/registrations", {
      method: "POST",
      body: JSON.stringify(registrationData),
    });
  },


  /*
   * STUDENT
   * VERIFY PAYMENT
   */

  verifyPayment: async (paymentData) => {
    return apiRequest("/registrations/verify-payment", {
      method: "POST",
      body: JSON.stringify(paymentData),
    });
  },


  /*
   * STUDENT
   * GET MY REGISTRATIONS
   */

  mine: async () => {
    return apiRequest("/registrations/my", {
      method: "GET",
    });
  },


  /*
   * STUDENT
   * GET SINGLE REGISTRATION
   */

  getMine: async (id) => {
    return apiRequest(`/registrations/my/${id}`, {
      method: "GET",
    });
  },

  get: async (id) => {
    return apiRequest(`/registrations/my/${id}`, {
      method: "GET",
    });
  },


  /*
   * ADMIN / SUPERADMIN
   * GET ALL PAID REGISTRATIONS
   */

  adminAll: async () => {
    return apiRequest("/registrations/admin/all", {
      method: "GET",
    });
  },

  manualCreate: async (registrationData) => {
    return apiRequest("/registrations/admin/manual", {
      method: "POST",
      body: JSON.stringify(registrationData),
    });
  },

  adminUpdate: async (registrationId, registrationData) => {
    return apiRequest(`/registrations/admin/${registrationId}`, {
      method: "PATCH",
      body: JSON.stringify(registrationData),
    });
  },
};

export const admitCardApi = {
  mine: async () => apiRequest("/admit-cards/student", { method: "GET" }),
};


/*
 * ==========================================
 * RESULT API
 * ==========================================
 */

export const resultApi = {
  mine: async () => {
    return apiRequest("/results/my", {
      method: "GET",
    });
  },
};


/*
 * ==========================================
 * AI API
 * ==========================================
 */

export const aiApi = {
  chat: async (message) => {
    return apiRequest("/ai/chat", {
      method: "POST",

      body: JSON.stringify({
        message,
      }),
    });
  },
};
