interface CommunityCardProps {
  displayName: string;
  hours: number;
  minutes: number;
  date: string;
}

const emojis = [
  '🐼', '🦊', '🐺', '🦅', '🐯', '🦉', '🐻', '🦁',
  '🐬', '🦋', '🐙', '🦎', '🐧', '🐨', '🦩', '🦈',
];

export default function CommunityCard({
  displayName,
  hours,
  minutes,
  date,
}: CommunityCardProps) {
  const emoji = emojis[displayName.length % emojis.length];

  const formattedDate = new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="feed-card">
      <div className="feed-avatar">{emoji}</div>
      <div className="feed-info">
        <div className="feed-name">{displayName}</div>
        <div className="feed-date">{formattedDate}</div>
      </div>
      <div className="feed-time">
        {hours}<span>h </span>{minutes}<span>m</span>
      </div>
    </div>
  );
}
