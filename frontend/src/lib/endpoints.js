/**
 * Every backend endpoint used by the frontend, in one place.
 * Paths mirror the Spring controllers exactly (see scripts/verify-contract.mjs).
 */
export const EP = {
  auth: {
    login: { method: "post", path: "/api/user_auth/login" },
    register: { method: "post", path: "/api/user_auth/register" },
    me: { method: "get", path: "/api/user_auth/me" },
    logout: { method: "post", path: "/api/user_auth/logout" },
    forgotPassword: { method: "post", path: "/api/user_auth/forgot-password" },
    resetPassword: { method: "post", path: "/api/user_auth/reset-password" },
    users: { method: "get", path: "/api/user_auth/users" },
    userRole: { method: "patch", path: "/api/user_auth/users/:id/role" },
  },
  customers: {
    list: { method: "get", path: "/api/customers" },
    get: { method: "get", path: "/api/customers/getCus/:id" },
    create: { method: "post", path: "/api/customers/create" },
    update: { method: "put", path: "/api/customers/update/:id" },
    remove: { method: "delete", path: "/api/customers/delete/:id" },
  },
  sites: {
    byCustomer: { method: "get", path: "/api/sites/all/:customerId" },
    get: { method: "get", path: "/api/sites/getSite/:id" },
    create: { method: "post", path: "/api/sites/create" },
    update: { method: "put", path: "/api/sites/update/:id" },
    remove: { method: "delete", path: "/api/sites/delete/:id" },
  },
  technicians: {
    list: { method: "get", path: "/api/technician/all" },
    get: { method: "get", path: "/api/technician/getTechnician/:id" },
    create: { method: "post", path: "/api/technician/create" },
    update: { method: "put", path: "/api/technician/update/:id" },
    remove: { method: "delete", path: "/api/technician/delete/:id" },
  },
  workOrders: {
    list: { method: "get", path: "/api/work-orders" },
    get: { method: "get", path: "/api/work-orders/:id" },
    create: { method: "post", path: "/api/work-orders" },
    update: { method: "put", path: "/api/work-orders/:id" },
    assign: { method: "patch", path: "/api/work-orders/:id/assign" },
    status: { method: "patch", path: "/api/work-orders/:id/status" },
    remove: { method: "delete", path: "/api/work-orders/:id" },
    history: { method: "get", path: "/api/work-orders/:id/history" },
    allHistory: { method: "get", path: "/api/work-orders/history" },
    stats: { method: "get", path: "/api/work-orders/dashboard/stats" },
    myCustomer: { method: "get", path: "/api/work-orders/my-customer" },
  },
  notifications: {
    send: { method: "post", path: "/api/notifications/send" },
  },
  email: {
    notify: { method: "post", path: "/api/email/notify" },
  },
};

/** Replace :params in a path template with encoded values. */
export function buildPath(template, params = {}) {
  return template.replace(/:([A-Za-z0-9_]+)/g, (_, key) => {
    const value = params[key];
    if (value === undefined || value === null) {
      throw new Error(`Missing path parameter "${key}" for ${template}`);
    }
    return encodeURIComponent(String(value));
  });
}

/** Call an endpoint descriptor with params and an optional body/config. */
export function call(api, descriptor, { params, body, config } = {}) {
  return api.request({
    method: descriptor.method,
    url: buildPath(descriptor.path, params),
    data: body,
    ...config,
  });
}
