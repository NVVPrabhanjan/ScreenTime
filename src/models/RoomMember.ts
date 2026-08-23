import mongoose, { Schema, Document } from 'mongoose';

export interface IRoomMember extends Document {
  roomCode: string;
  hashedId: string;
  userName: string;
  joinedAt: Date;
}

const RoomMemberSchema = new Schema<IRoomMember>(
  {
    roomCode: { type: String, required: true, index: true },
    hashedId: { type: String, required: true, index: true },
    userName: { type: String, required: true, trim: true },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Prevent duplicate membership in the same room
RoomMemberSchema.index({ roomCode: 1, hashedId: 1 }, { unique: true });

export default mongoose.models.RoomMember ||
  mongoose.model<IRoomMember>('RoomMember', RoomMemberSchema);
