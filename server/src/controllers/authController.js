import env from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as authService from '../services/authService.js';

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function getUploadedFileUrl(file) {
  if (!file) return '';
  return `/uploads/${file.filename}`;
}

export const register = asyncHandler(async (req, res) => {
  const logoUrl = getUploadedFileUrl(req.file);
  const { organization, token } = await authService.registerOrganization(req.validatedBody, logoUrl);

  res.cookie('org_token', token, getCookieOptions());
  return sendSuccess(res, 201, 'Organization registered successfully.', {
    organization,
    token,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { organization, token } = await authService.loginOrganization(req.validatedBody);

  res.cookie('org_token', token, getCookieOptions());
  return sendSuccess(res, 200, 'Logged in successfully.', {
    organization,
    token,
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('org_token', {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  });
  return sendSuccess(res, 200, 'Logged out successfully.');
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Authenticated organization retrieved.', {
    organization: req.organization,
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Organization profile retrieved.', {
    organization: req.organization,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const newLogoUrl = getUploadedFileUrl(req.file);
  const organization = await authService.updateOrganizationProfile(
    req.organizationId,
    req.validatedBody,
    newLogoUrl
  );
  return sendSuccess(res, 200, 'Organization profile updated.', { organization });
});

export const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await authService.getOrganizationDashboardStats(req.organizationId);
  return sendSuccess(res, 200, 'Dashboard statistics retrieved.', stats);
});
