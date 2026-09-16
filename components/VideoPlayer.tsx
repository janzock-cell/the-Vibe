import React from 'react';

interface VideoPlayerProps {
  src: string;
  className?: string;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ src, className }) => {
  return (
    <video
      src={src}
      className={`w-full h-full object-contain rounded-xl ${className}`}
      controls
      loop
      autoPlay
      muted
      playsInline // Wichtig für iOS Autoplay
      preload="auto"
    >
      Dein Browser unterstützt das Video-Tag nicht.
    </video>
  );
};

export default VideoPlayer;
