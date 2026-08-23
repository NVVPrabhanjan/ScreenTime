import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import UserMapping from '@/models/UserMapping';
import { hashAnonymousId } from '@/lib/hashId';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const anonymousId = searchParams.get('anonymousId');

    if (!anonymousId) {
      return NextResponse.json(
        { error: 'anonymousId parameter is required' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const hashedId = hashAnonymousId(anonymousId);

    const mapping = await UserMapping.findOne({ hashedId });
    if (!mapping) {
      return NextResponse.json({ mapped: false, user: null });
    }

    return NextResponse.json({
      mapped: true,
      user: {
        userName: mapping.userName,
        email: mapping.email,
        createdAt: mapping.createdAt,
      },
    });
  } catch (error) {
    console.error('Error fetching user mapping:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user mapping' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    await connectToDatabase();

    // -------------------------------------------------------------
    // ACTION 1: RECOVER ACCOUNT BY EMAIL
    // -------------------------------------------------------------
    if (action === 'recover') {
      const { email } = body;
      if (!email || !email.trim()) {
        return NextResponse.json(
          { error: 'Please enter your registered email address.' },
          { status: 400 }
        );
      }

      const formattedEmail = email.trim().toLowerCase();
      const existingMapping = await UserMapping.findOne({ email: formattedEmail });

      if (!existingMapping) {
        return NextResponse.json(
          { error: 'No account found matching this email address.' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        recovered: {
          anonymousId: existingMapping.anonymousId,
          userName: existingMapping.userName,
          email: existingMapping.email,
        },
      });
    }

    // -------------------------------------------------------------
    // ACTION 2: MAP / REGISTER USERNAME + EMAIL
    // -------------------------------------------------------------
    const { anonymousId, userName, email } = body;

    if (!anonymousId || !userName || !email) {
      return NextResponse.json(
        { error: 'AnonymousId, Username, and Email are required.' },
        { status: 400 }
      );
    }

    const formattedUserName = userName.trim();
    const formattedEmail = email.trim().toLowerCase();
    const hashedId = hashAnonymousId(anonymousId);

    // Check if email is already mapped to another hashedId
    const emailMatch = await UserMapping.findOne({ email: formattedEmail });
    if (emailMatch && emailMatch.hashedId !== hashedId) {
      return NextResponse.json(
        {
          error:
            'This email is already linked to another device account. Use "Recover Account" to restore stats on this device!',
          canRecover: true,
        },
        { status: 409 }
      );
    }

    // Upsert user mapping
    let mapping = await UserMapping.findOne({ hashedId });
    if (mapping) {
      mapping.userName = formattedUserName;
      mapping.email = formattedEmail;
      mapping.anonymousId = anonymousId;
      await mapping.save();
    } else {
      mapping = await UserMapping.create({
        hashedId,
        anonymousId,
        userName: formattedUserName,
        email: formattedEmail,
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        userName: mapping.userName,
        email: mapping.email,
      },
    });
  } catch (error) {
    console.error('Error saving user mapping:', error);
    return NextResponse.json(
      { error: 'Failed to save user mapping' },
      { status: 500 }
    );
  }
}
