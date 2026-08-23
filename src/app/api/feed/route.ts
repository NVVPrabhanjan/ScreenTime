import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import ScreenTimeRecord from '@/models/ScreenTimeRecord';
import { generateRandomName } from '@/lib/randomName';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '30', 10);

    // Fetch recent records from ALL users
    const records = await ScreenTimeRecord.find()
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 100))
      .select('-__v');

    // Assign a random name per unique hashedId (consistent within a single response)
    const nameMap = new Map<string, string>();
    const feedItems = records.map((record) => {
      if (!nameMap.has(record.hashedId)) {
        nameMap.set(record.hashedId, generateRandomName());
      }

      return {
        id: record._id,
        displayName: nameMap.get(record.hashedId),
        extractedTime: record.extractedTime,
        date: record.date,
        createdAt: record.createdAt,
      };
    });

    // Community average for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRecords = records.filter(
      (r) => new Date(r.date) >= today
    );
    const communityAvg =
      todayRecords.length > 0
        ? Math.round(
            todayRecords.reduce(
              (sum, r) => sum + r.extractedTime.totalMinutes,
              0
            ) / todayRecords.length
          )
        : 0;

    return NextResponse.json({
      feed: feedItems,
      communityStats: {
        totalEntries: records.length,
        todayAvgMinutes: communityAvg,
        todayAvgHours: Math.floor(communityAvg / 60),
        todayAvgRemainingMinutes: communityAvg % 60,
      },
    });
  } catch (error) {
    console.error('Feed error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
