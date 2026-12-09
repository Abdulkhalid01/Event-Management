import crypto from 'crypto';

function uid(prefix = 'sec') {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

export function createDefaultLandingPageConfig(eventData = {}) {
  return {
    heading: eventData.title || 'Annual Innovation & Tech Summit',
    description:
      eventData.description ||
      'Join industry leaders, builders, and innovators for an unforgettable experience filled with keynotes, networking, and hands-on sessions.',
    highlights: [
      'Inspiring keynote sessions from industry pioneers',
      'Interactive workshops and live demonstrations',
      'Curated networking with peers and mentors',
    ],
    bannerUrl: eventData.bannerUrl || '',
    theme: {
      primaryColor: '#4F46E5',
      accentColor: '#0EA5E9',
      backgroundColor: '#F8FAFC',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      fontFamily: 'Inter',
      buttonStyle: 'rounded',
    },
    sections: [
      {
        id: uid('about'),
        type: 'about',
        title: 'About the Event',
        subtitle: 'Why you should attend',
        content:
          eventData.description ||
          'Discover fresh perspectives, practical strategies, and meaningful connections designed to accelerate your growth.',
        imageUrl: '',
        items: [],
        isVisible: true,
      },
      {
        id: uid('schedule'),
        type: 'schedule',
        title: 'Event Schedule',
        subtitle: 'A curated agenda for the day',
        content: 'Plan your day across keynotes, breakout tracks, and networking breaks.',
        imageUrl: '',
        items: [
          {
            time: eventData.startTime || '09:30 AM',
            title: 'Registration & Welcome Coffee',
            speaker: 'Event Host Team',
            description: 'Check in, pick up your badge, and connect with fellow attendees.',
          },
          {
            time: '10:30 AM',
            title: 'Opening Keynote',
            speaker: 'Keynote Speaker',
            description: 'Setting the vision and exploring key industry trends.',
          },
        ],
        isVisible: true,
      },
      {
        id: uid('speakers'),
        type: 'speakers',
        title: 'Speakers & Guests',
        subtitle: 'Learn from experienced practitioners',
        content: 'Meet the voices shaping the conversation.',
        imageUrl: '',
        items: [
          {
            name: 'Aarav Mehta',
            role: 'Principal Architect, TechCorp',
            bio: '12+ years building scalable cloud platforms and developer ecosystems.',
            photoUrl: '',
          },
          {
            name: 'Priya Nair',
            role: 'VP of Product, InnovateLabs',
            bio: 'Passionate about human-centered design and high-growth product strategy.',
            photoUrl: '',
          },
        ],
        isVisible: true,
      },
      {
        id: uid('sponsors'),
        type: 'sponsors',
        title: 'Our Sponsors & Partners',
        subtitle: 'Supported by leading organizations',
        content: 'Thank you to the partners making this gathering possible.',
        imageUrl: '',
        items: [
          {
            name: 'CloudScale Systems',
            tier: 'Gold Sponsor',
            website: 'https://example.com',
            logoUrl: '',
          },
          {
            name: 'DevForge Labs',
            tier: 'Community Partner',
            website: 'https://example.com',
            logoUrl: '',
          },
        ],
        isVisible: true,
      },
      {
        id: uid('venue'),
        type: 'venue',
        title: 'Venue Details',
        subtitle: 'Where to join us',
        content:
          eventData.eventType === 'Online'
            ? `This is an online event. Joining details will be emailed after registration. Platform/Location: ${eventData.venue || 'Virtual Stage'}`
            : `Join us in person at ${eventData.venue || 'Main Convention Center'}. Doors open 30 minutes prior to start time.`,
        imageUrl: '',
        items: [
          {
            label: 'Location',
            value: eventData.venue || 'To be announced',
          },
          {
            label: 'Format',
            value: eventData.eventType || 'Offline',
          },
        ],
        isVisible: true,
      },
      {
        id: uid('faq'),
        type: 'faq',
        title: 'Frequently Asked Questions',
        subtitle: 'Everything you need to know',
        content: '',
        imageUrl: '',
        items: [
          {
            question: 'Is registration free?',
            answer: 'Yes, all ticket categories for this event are completely free of charge.',
          },
          {
            question: 'Will I receive a confirmation email?',
            answer: 'Yes, you will receive a unique Registration ID and confirmation email immediately after registering.',
          },
        ],
        isVisible: true,
      },
      {
        id: uid('contact'),
        type: 'contact',
        title: 'Contact Information',
        subtitle: 'Questions? Reach out to the organizers',
        content: 'Our organizing team is happy to help with accessibility, group inquiries, or schedule questions.',
        imageUrl: '',
        items: [
          {
            label: 'Organizer',
            value: eventData.organizerName || 'Event Organizing Team',
          },
          {
            label: 'Email',
            value: eventData.contactEmail || '',
          },
          {
            label: 'Phone',
            value: eventData.contactPhone || '',
          },
        ],
        isVisible: true,
      },
    ],
  };
}

export function createDefaultRegistrationFormSchema() {
  return [
    {
      id: uid('fld'),
      label: 'Full Name',
      type: 'short_text',
      required: true,
      placeholder: 'Enter your full name',
      options: [],
    },
    {
      id: uid('fld'),
      label: 'Email Address',
      type: 'email',
      required: true,
      placeholder: 'you@example.com',
      options: [],
    },
    {
      id: uid('fld'),
      label: 'Phone Number',
      type: 'phone',
      required: true,
      placeholder: '+91 98765 43210',
      options: [],
    },
    {
      id: uid('fld'),
      label: 'Company / College',
      type: 'short_text',
      required: false,
      placeholder: 'Your organization or institution',
      options: [],
    },
    {
      id: uid('fld'),
      label: 'How did you hear about this event?',
      type: 'dropdown',
      required: false,
      placeholder: 'Select an option',
      options: ['Social Media', 'Friend / Colleague', 'Newsletter', 'Website', 'Other'],
    },
  ];
}

export function createDefaultTicketCategories(eventDate) {
  const now = new Date();
  const end = eventDate ? new Date(eventDate) : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  // Ensure endDate is at least end of event day or 30 days ahead if eventDate is today/past
  const safeEnd = end > now ? new Date(end.setHours(23, 59, 59, 999)) : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  return [
    {
      name: 'General Pass',
      description: 'Standard free admission to all main sessions.',
      quantity: 100,
      soldCount: 0,
      startDate: now,
      endDate: safeEnd,
    },
  ];
}
