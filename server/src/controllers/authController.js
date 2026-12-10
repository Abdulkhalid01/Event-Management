import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as authService from '../services/authService.js';
import { uploadImageBuffer } from '../services/mediaService.js';
import { deleteFromCloudinary } from '../config/cloudinary.js';
import { getAuthCookieOptions, getClearCookieOptions } from '../utils/cookies.js';

const ORG_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const register = asyncHandler(async (req, res) => {
  let logoMedia = { imageUrl: '', publicId: '' };
  if (req.file) {
    logoMedia = await uploadImageBuffer(req.file.buffer, 'eventhub/organizations');
  }

  try {
    const { organization, token } = await authService.registerOrganization(req.validatedBody, logoMedia);
    res.cookie('org_token', token, getAuthCookieOptions(ORG_COOKIE_MAX_AGE));
    return sendSuccess(res, 201, 'Organization registered successfully.', {
      organization,
      token,
    });
  } catch (err) {
    if (logoMedia.publicId) {
      await deleteFromCloudinary(logoMedia.publicId);
    }
    throw err;
  }
});

export const login = asyncHandler(async (req, res) => {
  const { organization, token } = await authService.loginOrganization(req.validatedBody);

  res.cookie('org_token', token, getAuthCookieOptions(ORG_COOKIE_MAX_AGE));
  return sendSuccess(res, 200, 'Logged in successfully.', {
    organization,
    token,
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('org_token', getClearCookieOptions());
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
  let newLogoMedia = null;
  if (req.file) {
    newLogoMedia = await uploadImageBuffer(
      req.file.buffer,
      `eventhub/org_${req.organizationId}/logo`
    );
  }

  try {
    const organization = await authService.updateOrganizationProfile(
      req.organizationId,
      req.validatedBody,
      newLogoMedia
    );
    return sendSuccess(res, 200, 'Organization profile updated.', { organization });
  } catch (err) {
    if (newLogoMedia?.publicId) {
      await deleteFromCloudinary(newLogoMedia.publicId);
    }
    throw err;
  }
});

export const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await authService.getOrganizationDashboardStats(req.organizationId);
  return sendSuccess(res, 200, 'Dashboard statistics retrieved.', stats);
});
