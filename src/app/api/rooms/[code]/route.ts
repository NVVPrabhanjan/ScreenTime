import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Room from '@/models/Room';
import RoomMember from '@/models/RoomMember';
import ScreenTimeRecord from '@/models/ScreenTimeRecord';
import ChallengeResult, { IRankingItem } from '@/models/ChallengeResult';
import { hashAnonymousId } from '@/lib/hashId';
import { getDailyAlias } from '@/lib/dailyAlias';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const formattedCode = code.trim().toUpperCase();
    const { searchParams } = new URL(req.url);
    const anonymousId = searchParams.get('anonymousId');

    if (!anonymousId) {
      return NextResponse.json(
        { error: 'anonymousId is required' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const requestingHashedId = hashAnonymousId(anonymousId);

    const room = await Room.findOne({ code: formattedCode });
    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const members = await RoomMember.find({ roomCode: formattedCode });
    const isMember = members.some((m) => m.hashedId === requestingHashedId);

    if (!isMember) {
      return NextResponse.json(
        { error: 'You are not a member of this room. Please join first.' },
        { status: 403 }
      );
    }

    const now = new Date();

    // -------------------------------------------------------------
    // 1. Check if current challenge cycle has ended -> Reveal & Rollover
    // -------------------------------------------------------------
    if (now >= new Date(room.currentChallenge.endDate) && !room.currentChallenge.isCompleted) {
      const startDate = new Date(room.currentChallenge.startDate);
      const endDate = new Date(room.currentChallenge.endDate);

      const memberHashedIds = members.map((m) => m.hashedId);

      // Aggregate total screen time for each member during the challenge period
      const records = await ScreenTimeRecord.find({
        hashedId: { $in: memberHashedIds },
        date: { $gte: startDate, $lte: endDate },
      });

      const memberStatsMap: Record<
        string,
        { totalMinutes: number; dates: Set<string> }
      > = {};

      members.forEach((m) => {
        memberStatsMap[m.hashedId] = { totalMinutes: 0, dates: new Set() };
      });

      records.forEach((r) => {
        if (memberStatsMap[r.hashedId]) {
          memberStatsMap[r.hashedId].totalMinutes += r.extractedTime.totalMinutes;
          const dateStr = new Date(r.date).toISOString().split('T')[0];
          memberStatsMap[r.hashedId].dates.add(dateStr);
        }
      });

      const memberMap: Record<string, string> = {};
      members.forEach((m) => {
        memberMap[m.hashedId] = m.userName;
      });

      const totalDaysInChallenge = Math.max(
        1,
        Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
      );

      const rankingsList = Object.keys(memberStatsMap).map((hId) => {
        const stats = memberStatsMap[hId];
        return {
          hashedId: hId,
          userName: memberMap[hId] || 'Anonymous',
          totalMinutes: stats.totalMinutes,
          avgDailyMinutes: Math.round(stats.totalMinutes / totalDaysInChallenge),
          daysActive: stats.dates.size,
          rank: 0,
        };
      });

      // Sort by total minutes descending
      rankingsList.sort((a, b) => b.totalMinutes - a.totalMinutes);
      rankingsList.forEach((item, index) => {
        item.rank = index + 1;
      });

      // Save Challenge Result
      await ChallengeResult.create({
        roomCode: formattedCode,
        challengeNumber: room.currentChallenge.challengeNumber,
        startDate,
        endDate,
        rankings: rankingsList,
        revealedAt: now,
      });

      // Rollover to new 1-month challenge
      const newStart = new Date(endDate);
      const newEnd = new Date(newStart.getTime() + 30 * 24 * 60 * 60 * 1000);

      room.currentChallenge = {
        startDate: newStart,
        endDate: newEnd,
        challengeNumber: room.currentChallenge.challengeNumber + 1,
        isCompleted: false,
      };
      await room.save();
    }

    // -------------------------------------------------------------
    // 2. Fetch TODAY'S Screen Time (Strict Today Only + Daily Alias)
    // -------------------------------------------------------------
    const dateStrToday = now.toISOString().split('T')[0];
    const startOfToday = new Date(`${dateStrToday}T00:00:00.000Z`);
    const endOfToday = new Date(`${dateStrToday}T23:59:59.999Z`);

    const memberHashedIds = members.map((m) => m.hashedId);

    const todayRecords = await ScreenTimeRecord.find({
      hashedId: { $in: memberHashedIds },
      date: { $gte: startOfToday, $lte: endOfToday },
    }).sort({ updatedAt: -1 });

    // Latest record per member for today
    const latestTodayMap: Record<string, typeof todayRecords[0]> = {};
    todayRecords.forEach((record) => {
      if (!latestTodayMap[record.hashedId]) {
        latestTodayMap[record.hashedId] = record;
      }
    });

    const todayLeaderboard = members.map((m) => {
      const alias = getDailyAlias(m.hashedId, formattedCode, dateStrToday);
      const record = latestTodayMap[m.hashedId];
      const isCurrentUser = m.hashedId === requestingHashedId;

      return {
        id: m.hashedId,
        alias,
        isCurrentUser,
        hasUploaded: !!record,
        hours: record ? record.extractedTime.hours : 0,
        minutes: record ? record.extractedTime.minutes : 0,
        totalMinutes: record ? record.extractedTime.totalMinutes : 0,
        updatedAt: record ? record.updatedAt : null,
      };
    });

    // Sort today's leaderboard by totalMinutes descending
    todayLeaderboard.sort((a, b) => b.totalMinutes - a.totalMinutes);

    // -------------------------------------------------------------
    // 3. Fetch Past Revealed Challenge Results
    // -------------------------------------------------------------
    const pastResults = await ChallengeResult.find({ roomCode: formattedCode }).sort({
      challengeNumber: -1,
    });

    return NextResponse.json({
      room: {
        code: room.code,
        name: room.name,
        currentChallenge: room.currentChallenge,
        memberCount: members.length,
        isCreator: room.createdByHashedId === requestingHashedId,
      },
      todayDate: dateStrToday,
      todayLeaderboard,
      pastResults: pastResults.map((pr) => ({
        challengeNumber: pr.challengeNumber,
        startDate: pr.startDate,
        endDate: pr.endDate,
        rankings: pr.rankings.map((r: IRankingItem) => ({
          rank: r.rank,
          userName: r.userName,
          totalHours: Math.floor(r.totalMinutes / 60),
          totalMinutes: r.totalMinutes % 60,
          avgDailyHours: Math.floor(r.avgDailyMinutes / 60),
          avgDailyMinutes: r.avgDailyMinutes % 60,
          daysActive: r.daysActive,
        })),
        revealedAt: pr.revealedAt,
      })),
    });
  } catch (error) {
    console.error('Error fetching room details:', error);
    return NextResponse.json(
      { error: 'Failed to fetch room details' },
      { status: 500 }
    );
  }
}
