import mongoose from 'mongoose';

const landingSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faq', 'contact'],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    subtitle: { type: String, default: '', trim: true, maxlength: 240 },
    content: { type: String, default: '', trim: true, maxlength: 4000 },
    imageUrl: { type: String, default: '' },
    publicId: { type: String, default: '' },
    items: { type: [mongoose.Schema.Types.Mixed], default: [] },
    isVisible: { type: Boolean, default: true },
  },
  { _id: false }
);

const formFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true, maxlength: 120 },
    type: {
      type: String,
      enum: [
        'short_text',
        'long_text',
        'email',
        'phone',
        'number',
        'dropdown',
        'radio',
        'checkbox',
        'date',
      ],
      required: true,
    },
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: '', trim: true, maxlength: 160 },
    options: { type: [String], default: [] },
  },
  { _id: false }
);

const ticketCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', trim: true, maxlength: 400 },
    quantity: { type: Number, required: true, min: 1 },
    soldCount: { type: Number, default: 0, min: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
  },
  { _id: true }
);

const eventSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      minlength: [3, 'Event name must be at least 3 characters'],
      maxlength: [160, 'Event name cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      trim: true,
      maxlength: 80,
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true,
    },
    venue: {
      type: String,
      required: [true, 'Venue or location is required'],
      trim: true,
      maxlength: 300,
    },
    eventType: {
      type: String,
      enum: ['Online', 'Offline'],
      required: [true, 'Event type is required'],
    },
    organizerName: {
      type: String,
      required: [true, 'Organizer name is required'],
      trim: true,
      maxlength: 120,
    },
    contactEmail: {
      type: String,
      required: [true, 'Contact email is required'],
      trim: true,
      lowercase: true,
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
    },
    bannerUrl: {
      type: String,
      default: '',
    },
    bannerPublicId: {
      type: String,
      default: '',
    },
    logoUrl: {
      type: String,
      default: '',
    },
    logoPublicId: {
      type: String,
      default: '',
    },
    images: {
      type: [
        new mongoose.Schema(
          {
            imageUrl: { type: String, required: true, trim: true },
            publicId: { type: String, default: '', trim: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    status: {
      type: String,
      enum: ['Draft', 'Published', 'Unpublished', 'Cancelled'],
      default: 'Draft',
      index: true,
    },
    registrationsOpen: {
      type: Boolean,
      default: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    maxRegistrations: {
      type: Number,
      required: true,
      min: [1, 'Maximum registrations must be at least 1'],
      default: 100,
    },
    totalRegistrations: {
      type: Number,
      default: 0,
      min: 0,
    },
    landingPageConfig: {
      heading: { type: String, default: '' },
      description: { type: String, default: '' },
      highlights: { type: [String], default: [] },
      bannerUrl: { type: String, default: '' },
      bannerPublicId: { type: String, default: '' },
      theme: {
        primaryColor: { type: String, default: '#4F46E5' },
        accentColor: { type: String, default: '#0EA5E9' },
        backgroundColor: { type: String, default: '#F8FAFC' },
        surfaceColor: { type: String, default: '#FFFFFF' },
        textColor: { type: String, default: '#0F172A' },
        fontFamily: { type: String, default: 'Inter' },
        buttonStyle: { type: String, enum: ['rounded', 'pill', 'square'], default: 'rounded' },
      },
      sections: { type: [landingSectionSchema], default: [] },
    },
    registrationFormSchema: {
      type: [formFieldSchema],
      default: [],
    },
    ticketCategories: {
      type: [ticketCategorySchema],
      default: [],
    },
    takenDownByAdmin: {
      type: Boolean,
      default: false,
    },
    takedownReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

eventSchema.index({ organizationId: 1, createdAt: -1 });
eventSchema.index({ organizationId: 1, status: 1 });

const Event = mongoose.model('Event', eventSchema);
export default Event;
