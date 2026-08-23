import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Room from '@/models/Room';
import RoomMember from '@/models/RoomMember';
import { hashAnonymousId } from '@/lib/hashId';
import crypto from 'crypto';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'SQ-';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function POST(req: Request) {
  try {
    const { name, userName, anonymousId, startDate } = await req.json();

    if (!name || !userName || !anonymousId) {
      return NextResponse.json(
        { error: 'Room name, user name, and anonymousId are required' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const hashedId = hashAnonymousId(anonymousId);

    // Generate unique code
    let code = generateRoomCode();
    let existingRoom = await Room.findOne({ code });
    while (existingRoom) {
      code = generateRoomCode();
      existingRoom = await Room.findOne({ code });
    }

    const challengeStart = startDate ? new Date(startDate) : new Date();
    // Default 1-month challenge duration (30 days)
    const challengeEnd = new Date(challengeStart.getTime() + 30 * 24 * 60 * 60 * 1000);

    const newRoom = await Room.create({
      code,
      name: name.trim(),
      createdByHashedId: hashedId,
      currentChallenge: {
        startDate: challengeStart,
        endDate: challengeEnd,
        challengeNumber: 1,
        isCompleted: false,
      },
    });

    // Automatically join creator as first member
    await RoomMember.create({
      roomCode: code,
      hashedId,
      userName: userName.trim(),
      joinedAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      room: {
        code: newRoom.code,
        name: newRoom.name,
        currentChallenge: newRoom.currentChallenge,
        createdAt: newRoom.createdAt,
      },
    });
  } catch (error) {
    console.error('Error creating room:', error);
    return NextResponse.json(
      { error: 'Failed to create room' },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const anonymousId = searchParams.get('anonymousId');

    if (!anonymousId) {
      return NextResponse.json(
        { error: 'anonymousId query parameter is required' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const hashedId = hashAnonymousId(anonymousId);

    // Find all memberships for this user
    const memberships = await RoomMember.find({ hashedId });
    const roomCodes = memberships.map((m) => m.roomCode);

    if (roomCodes.length === 0) {
      return NextResponse.json({ rooms: [] });
    }

    const rooms = await Room.find({ code: { $in: roomCodes } }).sort({ createdAt: -1 });

    // Fetch member count per room
    const memberCounts = await RoomMember.aggregate([
      { $match: { roomCode: { $in: roomCodes } } },
      { $group: { _id: '$roomCode', count: { $sum: 1 } } },
    ]);

    const countMap: Record<string, number> = {};
    memberCounts.forEach((item) => {
      countMap[item._id] = item.count;
    });

    const roomList = rooms.map((room) => ({
      code: room.code,
      name: room.name,
      currentChallenge: room.currentChallenge,
      createdAt: room.createdAt,
      memberCount: countMap[room.code] || 1,
      isCreator: room.createdByHashedId === hashedId,
    }));

    return NextResponse.json({ rooms: roomList });
  } catch (error) {
    console.error('Error fetching rooms:', error);
    return NextResponse.json(
      { error: 'Failed to fetch rooms' },
      { status: 500 }
    );
  }
}
