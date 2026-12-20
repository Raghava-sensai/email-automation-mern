import { DeliveryLog } from "../models/DeliveryLog.js";

export const listLogs = async (req, res, next) => {
  try {
    const { status, eventName, email, page, limit } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (eventName) filter.eventName = { $regex: eventName, $options: "i" };
    if (email) filter.recipientEmail = { $regex: email, $options: "i" };

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      DeliveryLog.find(filter)
        .populate("triggerId", "name")
        .populate("templateId", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      DeliveryLog.countDocuments(filter)
    ]);

    res.json({
      ok: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    });
  } catch (err) {
    next(err);
  }
};
