module.exports = {
  openapi: '3.0.0',
  info: { title: 'Common Auth Server API', version: '1.0.0' },
  servers: [{ url: '/api' }],
  paths: {
    '/auth/request-otp': { post: { summary: 'Request WhatsApp OTP' } },
    '/auth/verify-otp': { post: { summary: 'Verify OTP and get tokens' } },
    '/auth/refresh-token': { post: { summary: 'Rotate refresh token' } },
    '/auth/logout': { post: { summary: 'Logout current refresh token' } },
    '/auth/me': { get: { summary: 'Get current app user profile' }, patch: { summary: 'Update current app profile' } },
    '/auth/sessions': { get: { summary: 'List active sessions' }, delete: { summary: 'Logout all sessions' } },
    '/admin/login': { post: { summary: 'Admin login' } },
    '/admin/apps': { get: { summary: 'List app clients' }, post: { summary: 'Create app client' } },
    '/admin/users': { get: { summary: 'List users' } },
    '/admin/audit-logs': { get: { summary: 'List OTP audit logs' } },
  },
};
