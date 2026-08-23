import mongoose, { Schema, Document } from 'mongoose';

export interface IScreenTimeRecord extends Document {
  hashedId: string;
  extractedTime: {
    hours: number;
    minutes: number;
    totalMinutes: number;
  };
  date: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ScreenTimeRecordSchema = new Schema<IScreenTimeRecord>(
  {
    hashedId: { type: String, required: true, index: true },
    extractedTime: {
      hours: { type: Number, required: true },
      minutes: { type: Number, required: true },
      totalMinutes: { type: Number, required: true },
    },
    date: { type: Date, required: true },
  },
  { timestamps: true }
);

// Compound index for efficient per-user monthly queries
ScreenTimeRecordSchema.index({ hashedId: 1, date: 1 });

export default mongoose.models.ScreenTimeRecord ||
  mongoose.model<IScreenTimeRecord>('ScreenTimeRecord', ScreenTimeRecordSchema);
