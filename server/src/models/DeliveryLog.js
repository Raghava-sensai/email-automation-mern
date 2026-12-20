import mongoose from "mongoose";

const deliveryLogSchema = new mongoose.Schema(
  {
    triggerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trigger",
      default: null
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Template",
      default: null
    },
    eventName: {
      type: String,
      required: true,
      index: true
    },
    recipientEmail: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ["sent", "failed", "skipped"],
      required: true,
      index: true
    },
    renderedSubject: {
      type: String,
      default: ""
    },
    previewUrl: {
      type: String,
      default: null
    },
    payloadSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    errorMessage: {
      type: String,
      default: null
    },
    durationMs: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

deliveryLogSchema.index({ createdAt: -1 });

export const DeliveryLog = mongoose.model("DeliveryLog", deliveryLogSchema);
