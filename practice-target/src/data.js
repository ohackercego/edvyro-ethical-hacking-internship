'use strict';
// Seed data for the Vidyanta Notice Board. Every person, number and notice is fictional.
// The phone numbers start with 0 after +91, so they cannot belong to anyone.
const users = [
  // The admin password is not shipped: set it at install time (an empty value never matches), and the old
  // demo default 'admin123' is refused by the app (F-15).
  { id: 1, email: 'admin@vidyanta.example', name: 'Portal Admin', role: 'admin', password: '', phone: '+91 01234 50001' },
  { id: 2, email: 'meera.iyer@vidyanta.example', name: 'Meera Iyer', role: 'faculty', password: 'Faculty-lab-2026', phone: '+91 01234 50002' },
  { id: 3, email: 'rohan.das@vidyanta.example', name: 'Rohan Das', role: 'student', password: 'Student-lab-2026', phone: '+91 01234 50003' },
  { id: 4, email: 'fatima.shaikh@vidyanta.example', name: 'Fatima Shaikh', role: 'student', password: 'Student-lab-2027', phone: '+91 01234 50004' },
];

const notices = [
  {
    id: 1,
    title: 'Mid-semester exam timetable',
    body: 'The timetable is in [the files area](/files?name=timetable-dec.txt).\n\nCheck your **room number** before the first paper.',
    author: 2,
    created: '2026-11-20',
  },
  {
    id: 2,
    title: 'Library hours during exams',
    body: 'The library stays open until **9 pm** from 1 to 19 December. Silent zones are on the first floor.',
    author: 1,
    created: '2026-11-24',
  },
  {
    id: 3,
    title: 'Exam rules',
    body: 'Read the [exam rules](/files?name=exam-rules.txt) before your first paper. *Phones stay in your bag.*',
    author: 2,
    created: '2026-11-26',
  },
];

const comments = [
  { id: 1, noticeId: 1, author: 3, text: 'Thanks for sharing. Is room 204 in the old block?', created: '2026-11-21' },
  { id: 2, noticeId: 1, author: 2, text: 'Yes, first floor of the old block.', created: '2026-11-21' },
];

module.exports = { users, notices, comments };
