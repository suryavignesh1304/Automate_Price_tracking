import React from 'react';

interface NotificationBadgeProps {
  count: number;
}

const NotificationBadge: React.FC<NotificationBadgeProps> = ({ count }) => {
  if (count === 0) return null;
  return (
    <span className="absolute top-2 right-4 bg-red-500 text-white text-xs rounded-full px-2 py-1">
      {count}
    </span>
  );
};

export default NotificationBadge;