import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Room from '@/models/Room';
import RoomMember from '@/models/RoomMember';
import { hashAnonymousId } from '@/lib/hashId';

export async function POST(req: Request) {
  try {
    const { roomCode, userName, anonymousId } = await req.json();

    if (!roomCode || !userName || !anonymousId) {
      return NextResponse.json(
        { error: 'Room code, username, and anonymousId are required' },
        { status: 400 }
      );
    }

    const formattedCode = roomCode.trim().toUpperCase();
    await connectToDatabase();
    const hashedId = hashAnonymousId(anonymousId);

    const room = await Room.findOne({ code: formattedCode });
    if (!room) {
      return NextResponse.json(
        { error: 'Room not found. Please check the room code.' },
        { status: 404 }
      );
    }

    let member = await RoomMember.findOne({ roomCode: formattedCode, hashedId });
    if (member) {
      // Update username if changed
      member.userName = userName.trim();
      await member.save();
    } else {
      member = await RoomMember.create({
        roomCode: formattedCode,
        hashedId,
        userName: userName.trim(),
        joinedAt: new Date(),
      });
    }

    return NextResponse.json({
      success: true,
      room: {
        code: room.code,
        name: room.name,
        currentChallenge: room.currentChallenge,
      },
      member: {
        userName: member.userName,
        joinedAt: member.joinedAt,
      },
    });
  } catch (error) {
    console.error('Error joining room:', error);
    return NextResponse.json(
      { error: 'Failed to join room' },
      { status: 500 }
    );
  }
}
