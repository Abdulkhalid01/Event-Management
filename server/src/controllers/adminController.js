import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as adminService from '../services/adminService.js';
import { getAuthCookieOptions, getClearCookieOptions } from '../utils/cookies.js';

const ADMIN_COOKIE_MAX_AGE = 24 * 60 * 60 * 1000;

export const login = asyncHandler(async (req, res) => {
  const { admin, token } = await adminService.loginAdmin(req.validatedBody);

  res.cookie('admin_token', token, getAuthCookieOptions(ADMIN_COOKIE_MAX_AGE));

  return sendSuccess(res, 200, 'Admin logged in successfully.', { admin, token });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('admin_token', getClearCookieOptions());
  return sendSuccess(res, 200, 'Admin logged out.');
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Admin session valid.', { admin: req.admin });
});

export const getOverview = asyncHandler(async (_req, res) => {
  const overview = await adminService.getAdminPlatformOverview();
  return sendSuccess(res, 200, 'Platform overview retrieved.', overview);
});

export const getOrganizations = asyncHandler(async (_req, res) => {
  const organizations = await adminService.listAllOrganizations();
  return sendSuccess(res, 200, 'Organizations retrieved.', { organizations });
});

export const setOrganizationActive = asyncHandler(async (req, res) => {
  const organization = await adminService.toggleOrganizationStatus(
    req.params.id,
    req.body.isActive
  );
  return sendSuccess(res, 200, 'Organization status updated.', { organization });
});

export const getEvents = asyncHandler(async (_req, res) => {
  const events = await adminService.listAllEventsForAdmin();
  return sendSuccess(res, 200, 'All platform events retrieved.', { events });
});

export const takeDownEvent = asyncHandler(async (req, res) => {
  const event = await adminService.takeDownEvent(req.params.id, req.body?.reason);
  return sendSuccess(res, 200, 'Event taken down.', { event });
});

export const restoreEvent = asyncHandler(async (req, res) => {
  const event = await adminService.restoreEvent(req.params.id);
  return sendSuccess(res, 200, 'Event restored.', { event });
});
