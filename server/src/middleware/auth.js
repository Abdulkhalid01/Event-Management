import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import Organization from '../models/Organization.js';
import Admin from '../models/Admin.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function extractToken(req, cookieName = 'org_token') {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }
  return null;
}

export const authenticateOrg = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req, 'org_token');
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired authentication token.');
  }

  if (decoded.type !== 'organization' || !decoded.id) {
    throw new ApiError(401, 'Invalid organization token.');
  }

  const org = await Organization.findById(decoded.id);
  if (!org) {
    throw new ApiError(401, 'Organization account not found.');
  }
  if (!org.isActive) {
    throw new ApiError(403, 'Organization account is deactivated. Contact platform support.');
  }

  req.organization = org;
  req.organizationId = org._id;
  next();
});

export const authenticateAdmin = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req, 'admin_token');
  if (!token) {
    throw new ApiError(401, 'Admin authentication required.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.adminJwtSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired admin token.');
  }

  if (decoded.type !== 'admin' || decoded.role !== 'admin' || !decoded.id) {
    throw new ApiError(403, 'Admin privileges required.');
  }

  const admin = await Admin.findById(decoded.id);
  if (!admin || !admin.isActive) {
    throw new ApiError(403, 'Admin account is unavailable.');
  }

  req.admin = admin;
  next();
});
