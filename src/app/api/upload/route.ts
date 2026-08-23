import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { hashAnonymousId } from '@/lib/hashId';
import ScreenTimeRecord from '@/models/ScreenTimeRecord';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { anonymousId, hours, minutes, date } = body;

    if (!anonymousId || hours === undefined || minutes === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: anonymousId, hours, minutes' },
        { status: 400 }
      );
    }

    const h = Math.max(0, Math.min(24, Number(hours) || 0));
    const m = Math.max(0, Math.min(59, Number(minutes) || 0));

    if (h === 0 && m === 0) {
      return NextResponse.json(
        { error: 'Screen time must be greater than 0' },
        { status: 400 }
      );
    }

    await dbConnect();

    const hashedId = hashAnonymousId(anonymousId);
    const totalMinutes = h * 60 + m;

    const record = await ScreenTimeRecord.create({
      hashedId,
      extractedTime: { hours: h, minutes: m, totalMinutes },
      date: date ? new Date(date) : new Date(),
    });

    return NextResponse.json({
      success: true,
      record: {
        id: record._id,
        extractedTime: record.extractedTime,
        date: record.date,
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Unknown error';
    const stack =
      error instanceof Error ? error.stack : String(error);
    console.error('Upload error:', message);
    console.error('Stack:', stack);
    return NextResponse.json(
      { error: 'Internal server error', details: message },
      { status: 500 }
    );
  }
}
