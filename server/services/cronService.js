const cron = require('node-cron');
const Item = require('../models/Item');
const User = require('../models/User');
const emailService = require('./emailService');

const initCronJobs = () => {
  // ── Run every day at 2:00 AM ─────────────────────────────
  cron.schedule('0 2 * * *', async () => {
    console.log('🕐 Cron: Running daily item maintenance...');
    await archiveOldItems();
  });

  console.log('✅ Cron jobs initialized');
};

// Archive items that are older than 60 days and still "open"
const archiveOldItems = async () => {
  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 60);

    const oldItems = await Item.find({
      status: 'open',
      createdAt: { $lt: cutoff },
    }).populate('postedBy', 'name email');

    if (oldItems.length === 0) {
      console.log('🕐 Cron: No items to archive today.');
      return;
    }

    for (const item of oldItems) {
      item.status = 'resolved'; // archive = resolved
      await item.save();

      // Email the owner
      if (item.postedBy?.email) {
        await emailService.itemExpired({
          email:     item.postedBy.email,
          name:      item.postedBy.name,
          itemTitle: item.title,
          itemId:    item._id.toString(),
        });
      }
    }

    console.log(`🕐 Cron: Archived ${oldItems.length} old items.`);
  } catch (err) {
    console.error('🕐 Cron error (archiveOldItems):', err.message);
  }
};

module.exports = { initCronJobs };
