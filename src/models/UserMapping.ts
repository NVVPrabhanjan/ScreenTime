import mongoose, { Schema, Document } from 'mongoose';

export interface IUserMapping extends Document {
  hashedId: string;
  anonymousId: string;
  userName: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserMappingSchema = new Schema<IUserMapping>(
  {
    hashedId: { type: String, required: true, unique: true, index: true },
    anonymousId: { type: String, required: true },
    userName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
  },
  { timestamps: true }
);

export default mongoose.models.UserMapping ||
  mongoose.model<IUserMapping>('UserMapping', UserMappingSchema);
