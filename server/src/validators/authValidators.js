import { z } from 'zod';
import { PHONE_REGEX } from '../utils/identifiers.js';

export const registerOrgSchema = z.object({
  name: z
    .string({ required_error: 'Organization name is required' })
    .trim()
    .min(2, 'Organization name must be at least 2 characters')
    .max(120, 'Organization name cannot exceed 120 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please provide a valid email address')
    .toLowerCase(),
  phone: z
    .string({ required_error: 'Phone number is required' })
    .trim()
    .regex(PHONE_REGEX, 'Please provide a valid phone number'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password cannot exceed 100 characters'),
  description: z
    .string()
    .trim()
    .max(1500, 'Description cannot exceed 1500 characters')
    .optional()
    .default(''),
});

export const loginOrgSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please provide a valid email address')
    .toLowerCase(),
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters')
    .max(120, 'Organization name cannot exceed 120 characters')
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Please provide a valid phone number')
    .optional(),
  description: z
    .string()
    .trim()
    .max(1500, 'Description cannot exceed 1500 characters')
    .optional(),
  removeLogo: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional(),
});
