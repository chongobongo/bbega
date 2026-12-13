// Video Player - simple, responsive video using the browser's built-in controls
// src\components\media\VideoPlayer.tsx
//
// Put video files in /public/videos and pass the path without "public",
// e.g. src="/videos/lesson-example.mp4"
//
// orientation:
//   "landscape" (default) - 16:9 box, filmed with the phone sideways or on a camera
//   "portrait"            - 9:16 box, filmed with the phone upright

type VideoPlayerProps = {
  src: string
  title: string                          // describes the video for screen readers
  orientation?: "landscape" | "portrait"
  poster?: string                        // optional image shown before the video plays, e.g. "/videos/lesson-example.jpg"
  captions?: string                      // optional .vtt captions file, e.g. "/videos/lesson-example.vtt"
  className?: string
}

const boxStyles = {
  // Full width of its space, but never wider than 896px on big monitors
  landscape: "aspect-video w-full max-w-4xl",
  // Centered and never taller than 80% of the screen, so the controls always stay visible.
  // Width is capped at 384px or whatever width gives an 80%-of-screen height, whichever is smaller.
  portrait: "mx-auto aspect-9/16 w-full max-w-[min(24rem,calc(80dvh*9/16))]",
}

export function VideoPlayer({
  src,
  title,
  orientation = "landscape",
  poster,
  captions,
  className = "",
}: VideoPlayerProps) {
  return (
    // The box has the video's shape from the start, so the page doesn't jump while the video loads
    <div className={`overflow-hidden rounded-lg bg-black shadow-md ${boxStyles[orientation]} ${className}`}>
      <video
        className="size-full"
        controls
        playsInline          // plays in the page on iPhones instead of forcing full screen
        preload="metadata"   // loads only the length and first frame until the student presses play
        poster={poster}
        aria-label={title}
      >
        <source src={src} type="video/mp4" />
        {captions && <track src={captions} kind="captions" srcLang="en" label="English" default />}
        Your browser does not support video playback.
      </video>
    </div>
  )
}
