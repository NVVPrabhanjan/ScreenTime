import mongoose, { Schema, Document } from 'mongoose';

export interface IRoom extends Document {
  code: string;
  name: string;
  createdByHashedId: string;
  currentChallenge: {
    startDate: Date;
    endDate: Date;
    challengeNumber: number;
    isCompleted: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const RoomSchema = new Schema<IRoom>(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    createdByHashedId: { type: String, required: true },
    currentChallenge: {
      startDate: { type: Date, required: true },
      endDate: { type: Date, required: true },
      challengeNumber: { type: Number, required: true, default: 1 },
      isCompleted: { type: Boolean, required: true, default: false },
    },
  },
  { timestamps: true }
);

export default mongoose.models.Room || mongoose.model<IRoom>('Room', RoomSchema);
