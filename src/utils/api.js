import axios from 'axios';

const STATE_CHANGING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

let csrfToken = null;
let csrfPromise = null;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

const fetchCsrfToken = async (forceRefresh = false) => {
  if (csrfToken && !forceRefresh) return csrfToken;
  if (csrfPromise && !forceRefresh) return csrfPromise;

  csrfPromise = api
    .get('/auth/csrf-token')
    .then(({ data }) => {
      csrfToken = data?.csrfToken || null;
      return csrfToken;
    })
    .finally(() => {
      csrfPromise = null;
    });

  return csrfPromise;
};

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (STATE_CHANGING_METHODS.has(method)) {
    const token = await fetchCsrfToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const headerToken = response.headers?.['x-csrf-token'];
    const bodyToken = response.data?.csrfToken;
    if (typeof bodyToken === 'string' && bodyToken) {
      csrfToken = bodyToken;
    } else if (typeof headerToken === 'string' && headerToken) {
      csrfToken = headerToken;
    }
    return response;
  },
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;
    const code = error?.response?.data?.code;
    const method = (originalRequest?.method || 'get').toLowerCase();

    if (
      status === 403 &&
      code === 'CSRF_ERROR' &&
      originalRequest &&
      STATE_CHANGING_METHODS.has(method) &&
      !originalRequest._csrfRetried
    ) {
      originalRequest._csrfRetried = true;
      csrfToken = null;
      const freshToken = await fetchCsrfToken(true);
      if (freshToken) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers['X-CSRF-Token'] = freshToken;
        return api(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
