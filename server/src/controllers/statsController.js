import { DeliveryLog } from "../models/DeliveryLog.js";
import { Template } from "../models/Template.js";
import { Trigger } from "../models/Trigger.js";

export const getStats = async (_req, res, next) => {
  try {
    const [statusAgg, eventAgg, templateCount, triggerCount, activeTriggerCount] =
      await Promise.all([
        DeliveryLog.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        DeliveryLog.aggregate([
          {
            $group: {
              _id: "$eventName",
              total: { $sum: 1 },
              sent: { $sum: { $cond: [{ $eq: ["$status", "sent"] }, 1, 0] } },
              failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
              skipped: { $sum: { $cond: [{ $eq: ["$status", "skipped"] }, 1, 0] } }
            }
          },
          { $sort: { total: -1 } }
        ]),
        Template.countDocuments(),
        Trigger.countDocuments(),
        Trigger.countDocuments({ isActive: true })
      ]);

    const counts = { sent: 0, failed: 0, skipped: 0 };
    for (const row of statusAgg) {
      if (row._id in counts) counts[row._id] = row.count;
    }

    const totalAttempts = counts.sent + counts.failed;
    const totalDeliveries = counts.sent + counts.failed + counts.skipped;
    const successRate =
      totalAttempts > 0 ? Number(((counts.sent / totalAttempts) * 100).toFixed(1)) : 0;

    res.json({
      ok: true,
      data: {
        totalDeliveries,
        sent: counts.sent,
        failed: counts.failed,
        skipped: counts.skipped,
        successRate,
        templateCount,
        triggerCount,
        activeTriggerCount,
        byEvent: eventAgg.map((e) => ({
          eventName: e._id,
          total: e.total,
          sent: e.sent,
          failed: e.failed,
          skipped: e.skipped
        }))
      }
    });
  } catch (err) {
    next(err);
  }
};
