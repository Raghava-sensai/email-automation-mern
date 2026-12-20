import mongoose from "mongoose";
import { extractVariables } from "../services/templateRenderer.js";

const templateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Template name is required"],
      unique: true,
      trim: true
    },
    subject: {
      type: String,
      required: [true, "Template subject is required"],
      trim: true
    },
    htmlBody: {
      type: String,
      required: [true, "Template HTML body is required"]
    },
    variables: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

templateSchema.pre("save", function syncVariables(next) {
  this.variables = extractVariables(this.subject, this.htmlBody);
  next();
});

templateSchema.pre("findOneAndUpdate", function syncVariablesOnUpdate(next) {
  const update = this.getUpdate() || {};
  const $set = update.$set || update;
  if ($set.subject !== undefined || $set.htmlBody !== undefined) {
    const nextVars = extractVariables($set.subject ?? "", $set.htmlBody ?? "");
    if (update.$set) {
      update.$set.variables = nextVars;
    } else {
      update.variables = nextVars;
    }
  }
  next();
});

export const Template = mongoose.model("Template", templateSchema);
