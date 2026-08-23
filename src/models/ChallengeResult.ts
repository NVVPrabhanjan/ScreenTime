import mongoose, { Schema, Document } from 'mongoose';

export interface IRankingItem {
  hashedId: string;
  userName: string;
  totalMinutes: number;
  avgDailyMinutes: number;
  daysActive: number;
  rank: number;
}

export interface IChallengeResult extends Document {
  roomCode: string;
  challengeNumber: number;
  startDate: Date;
  endDate: Date;
  rankings: IRankingItem[];
  revealedAt: Date;
}

const RankingItemSchema = new Schema<IRankingItem>({
  hashedId: { type: String, required: true },
  userName: { type: String, required: true },
  totalMinutes: { type: Number, required: true },
  avgDailyMinutes: { type: Number, required: true },
  daysActive: { type: Number, required: true },
  rank: { type: Number, required: true },
});

const ChallengeResultSchema = new Schema<IChallengeResult>(
  {
    roomCode: { type: String, required: true, index: true },
    challengeNumber: { type: Number, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    rankings: [RankingItemSchema],
    revealedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ChallengeResultSchema.index({ roomCode: 1, challengeNumber: 1 }, { unique: true });

export default mongoose.models.ChallengeResult ||
  mongoose.model<IChallengeResult>('ChallengeResult', ChallengeResultSchema);
