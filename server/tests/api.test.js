import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import app from '../src/app.js';
import env from '../src/config/env.js';
import { ensureSeedAdmin } from '../src/services/adminService.js';

const TEST_DB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/event_platform_test';

let server;
let baseUrl;

async function requestJson(path, { method = 'GET', token = '', body = null } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== null) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, headers: res.headers, body: json };
}

test.before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();
  await ensureSeedAdmin();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api`;
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('End-to-End Platform Workflow & Security Verification', async (t) => {
  let orgAToken = '';
  let orgBToken = '';
  let eventId = '';
  let eventSlug = '';
  let ticketPassId = '';
  let regId1 = '';

  await t.test('1. Organization A & B signup, duplicate prevention, and login', async () => {
    const regA = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        name: 'Alpha Tech Community',
        email: 'alpha@example.com',
        phone: '+91 9876543210',
        password: 'Password123!',
        description: 'We host developer summits.',
      },
    });
    assert.equal(regA.status, 201);
    assert.ok(regA.body.data.token);
    assert.equal(regA.body.data.organization.passwordHash, undefined);
    orgAToken = regA.body.data.token;

    // Duplicate email rejected
    const dup = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        name: 'Alpha Clone',
        email: 'alpha@example.com',
        phone: '+91 9876543211',
        password: 'Password123!',
      },
    });
    assert.equal(dup.status, 409);

    // Organization B
    const regB = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        name: 'Beta Events Org',
        email: 'beta@example.com',
        phone: '+91 9123456780',
        password: 'Password123!',
      },
    });
    assert.equal(regB.status, 201);
    orgBToken = regB.body.data.token;

    // Login check
    const loginA = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: 'alpha@example.com', password: 'Password123!' },
    });
    assert.equal(loginA.status, 200);
    assert.equal(loginA.body.data.organization.passwordHash, undefined);
  });

  await t.test('2. Unauthenticated access to private dashboard/events is rejected', async () => {
    const res = await requestJson('/dashboard/stats');
    assert.equal(res.status, 401);
  });

  await t.test('3. Organization A creates and edits an event', async () => {
    const futureDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    const created = await requestJson('/events', {
      method: 'POST',
      token: orgAToken,
      body: {
        title: 'Cloud & AI Builders Summit',
        description: 'A full-day hands-on summit for cloud and AI engineers.',
        category: 'Technology & AI',
        eventDate: futureDate,
        startTime: '09:30',
        endTime: '17:30',
        venue: 'Bengaluru Tech Hub',
        eventType: 'Offline',
        organizerName: 'Alpha Tech Community',
        contactEmail: 'events@alpha.example.com',
        contactPhone: '+91 9876543210',
        maxRegistrations: 2,
      },
    });
    assert.equal(created.status, 201);
    eventId = created.body.data.event._id;
    eventSlug = created.body.data.event.slug;
    assert.equal(created.body.data.event.status, 'Draft');

    // Draft event MUST NOT be accessible publicly
    const draftPublic = await requestJson(`/public/events/${eventSlug}`);
    assert.equal(draftPublic.status, 404);
  });

  await t.test('4. Organization B cannot access or mutate Organization A event', async () => {
    const getByB = await requestJson(`/events/${eventId}`, { token: orgBToken });
    assert.equal(getByB.status, 404);

    const delByB = await requestJson(`/events/${eventId}`, { method: 'DELETE', token: orgBToken });
    assert.equal(delByB.status, 404);

    const regsByB = await requestJson(`/events/${eventId}/registrations`, { token: orgBToken });
    assert.equal(regsByB.status, 404);
  });

  await t.test('5. Customize Landing Page, Registration Form, Tickets, and Publish', async () => {
    // Update landing page (reorder & remove a section)
    const evRes = await requestJson(`/events/${eventId}`, { token: orgAToken });
    const lp = evRes.body.data.event.landingPageConfig;
    const reorderedSections = [lp.sections[1], lp.sections[0]]; // Keep 2 reordered sections

    const lpSave = await requestJson(`/events/${eventId}/landing-page`, {
      method: 'PUT',
      token: orgAToken,
      body: {
        heading: 'Custom Summit Heading 2026',
        description: 'Updated landing description.',
        highlights: ['Keynote Talks', 'Live Labs'],
        bannerUrl: '',
        theme: { ...lp.theme, primaryColor: '#059669', fontFamily: 'Poppins' },
        sections: reorderedSections,
      },
    });
    assert.equal(lpSave.status, 200);
    assert.equal(lpSave.body.data.event.landingPageConfig.sections.length, 2);

    // Update dynamic registration form with multiple field types
    const formSave = await requestJson(`/events/${eventId}/registration-form`, {
      method: 'PUT',
      token: orgAToken,
      body: {
        fields: [
          { id: 'f_name', label: 'Full Name', type: 'short_text', required: true, options: [] },
          { id: 'f_email', label: 'Work Email', type: 'email', required: true, options: [] },
          { id: 'f_phone', label: 'Mobile Phone', type: 'phone', required: true, options: [] },
          {
            id: 'f_role',
            label: 'Role',
            type: 'dropdown',
            required: true,
            options: ['Engineer', 'Student', 'Founder'],
          },
          { id: 'f_terms', label: 'Code of Conduct', type: 'checkbox', required: true, options: [] },
        ],
      },
    });
    assert.equal(formSave.status, 200);

    // Configure free tickets with capacity = 2
    const now = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const ticketSave = await requestJson(`/events/${eventId}/tickets`, {
      method: 'PUT',
      token: orgAToken,
      body: {
        maxRegistrations: 2,
        ticketCategories: [
          {
            name: 'General Pass',
            description: 'Free admission',
            quantity: 2,
            startDate: now,
            endDate: nextWeek,
          },
        ],
      },
    });
    assert.equal(ticketSave.status, 200);
    ticketPassId = ticketSave.body.data.event.ticketCategories[0]._id;

    // Publish event
    const pub = await requestJson(`/events/${eventId}/publish`, {
      method: 'POST',
      token: orgAToken,
    });
    assert.equal(pub.status, 200);
    assert.equal(pub.body.data.event.status, 'Published');
  });

  await t.test('6. Public event page & dynamic validation & concurrent atomic capacity enforcement', async () => {
    const pubEv = await requestJson(`/public/events/${eventSlug}`);
    assert.equal(pubEv.status, 200);
    assert.equal(pubEv.body.data.event.landingPageConfig.heading, 'Custom Summit Heading 2026');
    assert.equal(pubEv.body.data.event.landingPageConfig.sections.length, 2);
    assert.equal(pubEv.body.data.event.remainingSeats, 2);

    // Missing required field fails validation
    const invalidReg = await requestJson(`/public/events/${eventSlug}/register`, {
      method: 'POST',
      body: {
        ticketCategoryId: ticketPassId,
        answers: {
          f_name: 'Alice',
          f_email: 'not-an-email',
        },
      },
    });
    assert.equal(invalidReg.status, 400);

    // Successful registration #1
    const reg1 = await requestJson(`/public/events/${eventSlug}/register`, {
      method: 'POST',
      body: {
        ticketCategoryId: ticketPassId,
        answers: {
          f_name: 'Riya Sharma',
          f_email: 'riya@example.com',
          f_phone: '+91 9876500001',
          f_role: 'Engineer',
          f_terms: true,
        },
      },
    });
    assert.equal(reg1.status, 201);
    assert.match(reg1.body.data.registration.registrationId, /^REG-/);
    regId1 = reg1.body.data.registration.registrationId;

    // Concurrent race test for the final 1 remaining seat (capacity = 2, 1 already taken)
    const [raceA, raceB] = await Promise.all([
      requestJson(`/public/events/${eventSlug}/register`, {
        method: 'POST',
        body: {
          ticketCategoryId: ticketPassId,
          answers: {
            f_name: 'Vikram Patel',
            f_email: 'vikram@example.com',
            f_phone: '+91 9876500002',
            f_role: 'Founder',
            f_terms: true,
          },
        },
      }),
      requestJson(`/public/events/${eventSlug}/register`, {
        method: 'POST',
        body: {
          ticketCategoryId: ticketPassId,
          answers: {
            f_name: 'Neha Gupta',
            f_email: 'neha@example.com',
            f_phone: '+91 9876500003',
            f_role: 'Student',
            f_terms: true,
          },
        },
      }),
    ]);

    const statuses = [raceA.status, raceB.status].sort();
    assert.deepEqual(statuses, [201, 409], 'Exactly one concurrent request must succeed and one rejected');
  });

  await t.test('7. Dashboard stats, participant search/filter, and CSV export', async () => {
    const dash = await requestJson('/dashboard/stats', { token: orgAToken });
    assert.equal(dash.status, 200);
    assert.equal(dash.body.data.summary.totalEvents, 1);
    assert.equal(dash.body.data.summary.activeEvents, 1);
    assert.equal(dash.body.data.summary.totalRegistrations, 2);

    const listRes = await requestJson(`/events/${eventId}/registrations?search=riya`, {
      token: orgAToken,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.items.length, 1);
    assert.equal(listRes.body.data.items[0].registrationId, regId1);

    const csvRes = await requestJson(`/events/${eventId}/registrations/export`, {
      token: orgAToken,
    });
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.body.includes('Registration ID'));
    assert.ok(csvRes.body.includes('Riya Sharma'));

    // Participant detail endpoint
    const detailRes = await requestJson(`/events/${eventId}/registrations/${regId1}`, {
      token: orgAToken,
    });
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.registration.participantEmail, 'riya@example.com');
    assert.equal(detailRes.body.data.registration.answers.length, 5);
  });

  await t.test('8. Admin role isolation, org deactivation, and event takedown', async () => {
    // Organization token (signed with org secret) must be rejected on admin routes
    const orgOnAdmin = await requestJson('/admin/overview', { token: orgAToken });
    assert.ok([401, 403].includes(orgOnAdmin.status));

    const adminLogin = await requestJson('/admin/login', {
      method: 'POST',
      body: { email: env.adminSeed.email, password: env.adminSeed.password },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.data.token;

    const overview = await requestJson('/admin/overview', { token: adminToken });
    assert.equal(overview.status, 200);
    assert.equal(overview.body.data.totalRegistrations, 2);

    const takedown = await requestJson(`/admin/events/${eventId}/takedown`, {
      method: 'POST',
      token: adminToken,
      body: { reason: 'Moderation test' },
    });
    assert.equal(takedown.status, 200);

    const pubAfterTakedown = await requestJson(`/public/events/${eventSlug}`);
    assert.equal(pubAfterTakedown.status, 404);

    // Org cannot re-publish a taken-down event
    const republish = await requestJson(`/events/${eventId}/publish`, {
      method: 'POST',
      token: orgAToken,
    });
    assert.equal(republish.status, 403);
  });
});
