import { Trigger } from "../models/Trigger.js";
import { Template } from "../models/Template.js";
import { AppError } from "../utils/AppError.js";

export const listTriggers = async (_req, res, next) => {
  try {
    const triggers = await Trigger.find()
      .populate("templateId", "name subject variables")
      .sort({ createdAt: -1 });
    res.json({ ok: true, data: triggers });
  } catch (err) {
    next(err);
  }
};

export const createTrigger = async (req, res, next) => {
  try {
    const template = await Template.findById(req.body.templateId);
    if (!template) {
      return next(new AppError("Referenced template does not exist", 404));
    }

    const trigger = await Trigger.create(req.body);
    await trigger.populate("templateId", "name subject variables");
    res.status(201).json({ ok: true, data: trigger });
  } catch (err) {
    next(err);
  }
};

export const updateTrigger = async (req, res, next) => {
  try {
    if (req.body.templateId !== undefined) {
      const template = await Template.findById(req.body.templateId);
      if (!template) {
        return next(new AppError("Referenced template does not exist", 404));
      }
    }

    const trigger = await Trigger.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate("templateId", "name subject variables");

    if (!trigger) {
      return next(new AppError("Trigger not found", 404));
    }

    res.json({ ok: true, data: trigger });
  } catch (err) {
    next(err);
  }
};

export const deleteTrigger = async (req, res, next) => {
  try {
    const trigger = await Trigger.findByIdAndDelete(req.params.id);
    if (!trigger) {
      return next(new AppError("Trigger not found", 404));
    }
    res.json({ ok: true, message: "Trigger deleted", data: { id: trigger._id } });
  } catch (err) {
    next(err);
  }
};
