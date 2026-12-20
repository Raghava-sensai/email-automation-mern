import mongoose from "mongoose";

const conditionSchema = new mongoose.Schema(
  {
    field: {
      type: String,
      required: true,
      trim: true
    },
    operator: {
      type: String,
      enum: ["eq", "neq", "lt", "gt"],
      required: true
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    }
  },
  { _id: false }
);

const triggerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Trigger name is required"],
      trim: true
    },
    eventName: {
      type: String,
      required: [true, "Event name is required"],
      trim: true,
      index: true
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Template",
      required: [true, "templateId is required"]
    },
    isActive: {
      type: Boolean,
      default: true
    },
    condition: {
      type: conditionSchema,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export const Trigger = mongoose.model("Trigger", triggerSchema);
