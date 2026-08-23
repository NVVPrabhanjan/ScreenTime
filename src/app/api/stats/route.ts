import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { hashAnonymousId } from '@/lib/hashId';
import ScreenTimeRecord from '@/models/ScreenTimeRecord';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const anonymousId = searchParams.get('anonymousId');
    const month = searchParams.get('month'); // format: 2026-08

    if (!anonymousId) {
      return NextResponse.json(
        { error: 'Missing anonymousId' },
        { status: 400 }
      );
    }

    const hashedId = hashAnonymousId(anonymousId);

    // Parse month range
    let startDate: Date, endDate: Date;
    if (month) {
      const [year, mon] = month.split('-').map(Number);
      startDate = new Date(year, mon - 1, 1);
      endDate = new Date(year, mon, 0, 23, 59, 59, 999);
    } else {
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        0,
        23, 59, 59, 999
      );
    }

    const records = await ScreenTimeRecord.find({
      hashedId,
      date: { $gte: startDate, $lte: endDate },
    }).sort({ date: 1 });

    const totalScreenshots = records.length;
    const totalMinutes = records.reduce(
      (sum, r) => sum + r.extractedTime.totalMinutes,
      0
    );

    // Group by day
    const dailyMap = new Map<string, { totalMinutes: number; count: number }>();
    for (const record of records) {
      const dayKey = record.date.toISOString().split('T')[0];
      const existing = dailyMap.get(dayKey) || { totalMinutes: 0, count: 0 };
      existing.totalMinutes += record.extractedTime.totalMinutes;
      existing.count += 1;
      dailyMap.set(dayKey, existing);
    }

    const dailyBreakdown = Array.from(dailyMap.entries()).map(
      ([date, data]) => ({
        date,
        totalMinutes: data.totalMinutes,
        hours: Math.floor(data.totalMinutes / 60),
        minutes: data.totalMinutes % 60,
        count: data.count,
      })
    );

    const uniqueDays = dailyMap.size;
    const avgMinutesPerDay =
      uniqueDays > 0 ? Math.round(totalMinutes / uniqueDays) : 0;

    return NextResponse.json({
      month:
        month ||
        `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}`,
      totalScreenshots,
      totalMinutes,
      totalHours: Math.floor(totalMinutes / 60),
      remainingMinutes: totalMinutes % 60,
      avgMinutesPerDay,
      avgHoursPerDay: Math.floor(avgMinutesPerDay / 60),
      avgRemainingMinutes: avgMinutesPerDay % 60,
      uniqueDays,
      dailyBreakdown,
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
