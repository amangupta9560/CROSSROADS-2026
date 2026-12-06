/**
 * Example Coordinator Seed Configuration (.js template)
 * Copy to `BACKEND/config/coordinators.local.js` (gitignored) and fill real details.
 * Never commit real passwords to version control.
 */
module.exports = [
  {
    name: 'Code Puzzle Coordinator',
    email: 'coord.codepuzzle@example.com',
    mobile: '9876543210',
    password: 'CHANGE_ME_INITIAL_PASSWORD',
    eventIds: ['code-puzzle'],
    role: 'coordinator'
  },
  {
    name: 'Technical Lead Coordinator',
    email: 'coord.tech@example.com',
    mobile: '9876543211',
    password: 'CHANGE_ME_INITIAL_PASSWORD',
    eventIds: ['project-exhibition', 'robo-race'],
    role: 'coordinator'
  }
];
