const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const Coordinator = require('../models/Coordinator');

const DEFAULT_JS_CONFIG = path.resolve(__dirname, '..', 'config', 'coordinators.local.js');
const DEFAULT_JSON_CONFIG = path.resolve(__dirname, '..', 'config', 'coordinators.local.json');

/**
 * Load coordinator configuration array cleanly from:
 * 1. Explicit CLI --file <path> or COORDINATOR_CONFIG_PATH env var (.js or .json)
 * 2. Local gitignored BACKEND/config/coordinators.local.js
 * 3. Local gitignored BACKEND/config/coordinators.local.json
 * 4. Optional COORDINATOR_SEED_JSON env var
 */
const loadCoordinatorConfigs = (customFilePath = null) => {
  const candidates = [
    customFilePath,
    process.env.COORDINATOR_CONFIG_PATH,
    DEFAULT_JS_CONFIG,
    DEFAULT_JSON_CONFIG
  ].filter(Boolean);

  for (const targetPath of candidates) {
    if (!fs.existsSync(targetPath)) continue;
    const ext = path.extname(targetPath).toLowerCase();
    let parsed;
    if (ext === '.js' || ext === '.cjs') {
      delete require.cache[require.resolve(targetPath)];
      parsed = require(targetPath);
    } else {
      parsed = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
    }
    if (!Array.isArray(parsed)) {
      throw new Error(`Coordinator config in ${targetPath} must export an array`);
    }
    return parsed;
  }

  if (process.env.COORDINATOR_SEED_JSON) {
    const parsed = JSON.parse(process.env.COORDINATOR_SEED_JSON);
    if (!Array.isArray(parsed)) {
      throw new Error('COORDINATOR_SEED_JSON must be a JSON array');
    }
    return parsed;
  }

  throw new Error(
    `Coordinator config not found at ${DEFAULT_JS_CONFIG}. Copy BACKEND/config/coordinators.example.js to BACKEND/config/coordinators.local.js.`
  );
};

/**
 * Seed coordinator accounts cleanly using bcrypt hashes.
 * Rejects duplicate emails in config and validates assigned eventIds against canonical fest events.
 * Preserves live admin assignments & updated user passwords unless forceReset is true.
 * When prune is true, deletes stale/dummy coordinator accounts whose email is not in entries.
 */
const seedCoordinators = async (entries, { forceReset = false, prune = false } = {}) => {
  const validEvents = new Set(Coordinator.VALID_EVENT_IDS);
  const seenEmails = new Set();
  const summary = { created: 0, updated: 0, skipped: 0, pruned: 0, accounts: [] };

  for (const item of entries) {
    const name = String(item?.name || '').trim();
    const email = String(item?.email || '').trim().toLowerCase();
    const mobile = String(item?.mobile || '').trim().slice(0, 30);
    const role = item?.role === 'coordinator' || !item?.role ? 'coordinator' : null;
    const rawPassword = String(item?.password || process.env.COORDINATOR_DEFAULT_PASSWORD || '');

    if (!name || !email || !email.includes('@')) {
      throw new Error(`Invalid coordinator entry (missing valid name/email): ${JSON.stringify({ name, email })}`);
    }
    if (!role) {
      throw new Error(`Invalid role for coordinator ${email}: must be "coordinator"`);
    }
    if (seenEmails.has(email)) {
      throw new Error(`Duplicate coordinator email in seed configuration: ${email}`);
    }
    seenEmails.add(email);

    if (!rawPassword || rawPassword === 'CHANGE_ME_INITIAL_PASSWORD' || rawPassword.length < 6) {
      throw new Error(`Missing or weak initial password for coordinator ${email} (minimum 6 characters)`);
    }

    const rawEventIds = Array.isArray(item?.eventIds) ? item.eventIds : [];
    const cleanEventIds = [...new Set(rawEventIds.map((ev) => String(ev || '').trim()))];
    const invalidEvents = cleanEventIds.filter((ev) => !validEvents.has(ev));
    if (invalidEvents.length > 0) {
      throw new Error(`Invalid eventIds for ${email}: ${invalidEvents.join(', ')}`);
    }

    const existing = await Coordinator.findOne({ email }).select('_id email name eventIds');
    if (existing && !forceReset) {
      summary.skipped += 1;
      summary.accounts.push({ email: existing.email, status: 'existing', eventIds: existing.eventIds });
      continue;
    }

    const passwordHash = Coordinator.hashPassword(rawPassword);
    const mustChangePassword = Boolean(item?.mustChangePassword);

    if (existing && forceReset) {
      existing.name = name;
      existing.mobile = mobile;
      existing.passwordHash = passwordHash;
      existing.eventIds = cleanEventIds;
      existing.isActive = true;
      existing.mustChangePassword = mustChangePassword;
      existing.failedLoginAttempts = 0;
      existing.lockUntil = null;
      existing.passwordChangedAt = new Date();
      await existing.save();
      summary.updated += 1;
      summary.accounts.push({ email: existing.email, status: 'reset', eventIds: existing.eventIds });
    } else {
      const created = await Coordinator.create({
        name,
        email,
        mobile,
        passwordHash,
        role: 'coordinator',
        eventIds: cleanEventIds,
        isActive: true,
        mustChangePassword
      });
      summary.created += 1;
      summary.accounts.push({ email: created.email, status: 'created', eventIds: created.eventIds });
    }
  }

  if (prune && seenEmails.size > 0) {
    const pruneRes = await Coordinator.deleteMany({ email: { $nin: Array.from(seenEmails) } });
    summary.pruned = pruneRes?.deletedCount || 0;
  }

  return summary;
};

if (require.main === module) {
  (async () => {
    try {
      const mongoUri = process.env.MONGO_URI;
      if (!mongoUri) {
        throw new Error('MONGO_URI missing in environment variables');
      }

      const fileIdx = process.argv.indexOf('--file');
      const customFile = fileIdx !== -1 ? process.argv[fileIdx + 1] : null;
      const forceReset = process.argv.includes('--force');
      const prune = process.argv.includes('--prune');

      const configs = loadCoordinatorConfigs(customFile);
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000, family: 4 });
      await Coordinator.createIndexes();

      const res = await seedCoordinators(configs, { forceReset, prune });
      console.log(
        `Coordinator seed complete — Created: ${res.created}, Reset: ${res.updated}, Preserved existing: ${res.skipped}, Pruned stale: ${res.pruned}`
      );
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('Failed to seed coordinators:', err.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    }
  })();
}

module.exports = {
  loadCoordinatorConfigs,
  seedCoordinators
};
