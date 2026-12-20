import { processEvent } from "../services/eventProcessor.js";

export const fireEvent = async (req, res, next) => {
  try {
    const summary = await processEvent(req.body);
    res.status(200).json({ ok: true, data: summary });
  } catch (err) {
    next(err);
  }
};
