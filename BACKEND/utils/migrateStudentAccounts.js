const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const { backfillAllStudentAccounts } = require('./studentProvisioning');

if (require.main === module) {
  (async () => {
    try {
      if (!process.env.MONGO_URI) {
        throw new Error('MONGO_URI missing in BACKEND/.env');
      }
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
        family: 4
      });
      const stats = await backfillAllStudentAccounts();
      console.log('[Student & RSVP Migration Complete]', JSON.stringify(stats, null, 2));
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('[Student & RSVP Migration Failed]', err.message);
      process.exit(1);
    }
  })();
}

module.exports = { backfillAllStudentAccounts };
