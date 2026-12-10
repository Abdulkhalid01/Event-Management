import { z } from 'zod';
import { PHONE_REGEX } from '../utils/identifiers.js';

export const createOrUpdateEventSchema = z.object({
  title: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(3, 'Event name must be at least 3 characters')
    .max(160, 'Event name cannot exceed 160 characters'),
  description: z
    .string({ required_error: 'Description is required' })
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description cannot exceed 5000 characters'),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(2, 'Category is required')
    .max(80),
  eventDate: z
    .string({ required_error: 'Event date is required' })
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Please provide a valid event date'),
  startTime: z.string({ required_error: 'Start time is required' }).trim().min(1, 'Start time is required'),
  endTime: z.string({ required_error: 'End time is required' }).trim().min(1, 'End time is required'),
  venue: z
    .string({ required_error: 'Venue or location is required' })
    .trim()
    .min(2, 'Venue or location is required')
    .max(300),
  eventType: z.enum(['Online', 'Offline'], {
    required_error: 'Event type must be Online or Offline',
  }),
  organizerName: z
    .string({ required_error: 'Organizer name is required' })
    .trim()
    .min(2, 'Organizer name is required')
    .max(120),
  contactEmail: z
    .string({ required_error: 'Contact email is required' })
    .trim()
    .email('Please provide a valid contact email'),
  contactPhone: z
    .string({ required_error: 'Contact phone is required' })
    .trim()
    .regex(PHONE_REGEX, 'Please provide a valid contact phone number'),
  maxRegistrations: z.coerce
    .number()
    .int()
    .min(1, 'Maximum registrations must be at least 1')
    .max(1000000)
    .optional(),
});

const sectionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faq', 'contact']),
  title: z.string().trim().min(1, 'Section title is required').max(160),
  subtitle: z.string().trim().max(240).optional().default(''),
  content: z.string().trim().max(4000).optional().default(''),
  imageUrl: z.string().trim().optional().default(''),
  publicId: z.string().trim().optional().default(''),
  items: z.array(z.any()).optional().default([]),
  isVisible: z.boolean().optional().default(true),
});

export const landingPageSchema = z.object({
  heading: z.string().trim().min(2, 'Page heading is required').max(180),
  description: z.string().trim().max(5000).optional().default(''),
  highlights: z.array(z.string().trim().max(200)).max(12).optional().default([]),
  bannerUrl: z.string().trim().optional().default(''),
  bannerPublicId: z.string().trim().optional().default(''),
  theme: z.object({
    primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid primary color').default('#4F46E5'),
    accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid accent color').default('#0EA5E9'),
    backgroundColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid background color').default('#F8FAFC'),
    surfaceColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid surface color').default('#FFFFFF'),
    textColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid text color').default('#0F172A'),
    fontFamily: z.enum(['Inter', 'Poppins', 'Playfair Display', 'Space Grotesk', 'System']).default('Inter'),
    buttonStyle: z.enum(['rounded', 'pill', 'square']).default('rounded'),
  }),
  sections: z.array(sectionSchema),
});

const formFieldItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1, 'Field label is required').max(120),
  type: z.enum([
    'short_text',
    'long_text',
    'email',
    'phone',
    'number',
    'dropdown',
    'radio',
    'checkbox',
    'date',
  ]),
  required: z.boolean().default(false),
  placeholder: z.string().trim().max(160).optional().default(''),
  options: z.array(z.string().trim().min(1)).optional().default([]),
});

export const registrationFormSchemaValidator = z.object({
  fields: z.array(formFieldItemSchema).min(1, 'At least one registration field is required'),
});

const ticketCategoryItemSchema = z
  .object({
    _id: z.string().optional(),
    name: z.string().trim().min(1, 'Ticket category name is required').max(100),
    description: z.string().trim().max(400).optional().default(''),
    quantity: z.coerce.number().int().min(1, 'Ticket quantity must be at least 1'),
    startDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid start date'),
    endDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid end date'),
  })
  .refine((item) => new Date(item.endDate) >= new Date(item.startDate), {
    message: 'Ticket registration end date must be after start date',
    path: ['endDate'],
  });

export const ticketsUpdateSchema = z.object({
  maxRegistrations: z.coerce.number().int().min(1, 'Maximum event registration limit must be at least 1'),
  ticketCategories: z
    .array(ticketCategoryItemSchema)
    .min(1, 'At least one ticket category is required'),
});
