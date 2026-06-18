/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

"use client";

import React, { useState, useRef, useEffect } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Player from "@vimeo/player";
import { motionVideos, ugcVideos, VideoItem } from "./data";

const formatTime = (secs: number) => {
  if (!secs || isNaN(secs)) return "0:00";
  const minutes = Math.floor(secs / 60);
  const seconds = Math.floor(secs % 60);
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
};

const CustomCursor = () => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    const updatePosition = (e: MouseEvent) => setPosition({ x: e.clientX, y: e.clientY });
    const updateHoverState = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      setIsHovering(!!target.closest('button, a, .click-overlay, [data-hoverable="true"], .group'));
    };

    window.addEventListener("mousemove", updatePosition);
    window.addEventListener("mouseover", updateHoverState);

    return () => {
      window.removeEventListener("mousemove", updatePosition);
      window.removeEventListener("mouseover", updateHoverState);
    };
  }, []);

  return (
    <motion.div
      className="fixed top-0 left-0 w-4 h-4 bg-white rounded-full pointer-events-none z-[9999] mix-blend-difference hidden sm:block"
      animate={{
        x: position.x - 8,
        y: position.y - 8,
        scale: isHovering ? 3 : 1,
        opacity: position.x === 0 && position.y === 0 ? 0 : 1,
      }}
      transition={{ type: "spring", stiffness: 500, damping: 28, mass: 0.5 }}
    />
  );
};

const VideoCard = ({ item }: { item: VideoItem }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false); 
  const [played, setPlayed] = useState(0);
  const [currentTime, setCurrentTime] = useState(0); 
  const [duration, setDuration] = useState(0);       
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showThumbnail, setShowThumbnail] = useState(true);
  
  const [vimeoThumbnail, setVimeoThumbnail] = useState<string>("");
  const [embedUrl, setEmbedUrl] = useState<string>(""); // We store the authorized iframe URL here

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [player, setPlayer] = useState<Player | null>(null);

  const cardAspectRatio = item.aspectRatio || "16/9";

  // Fetch Thumbnail & Authorized Embed URL directly from Vimeo
  useEffect(() => {
    if (item.vimeoUrl) {
      const oEmbedUrl = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(item.vimeoUrl)}&width=1280`;
      fetch(oEmbedUrl)
        .then((res) => res.json())
        .then((data) => {
          if (data) {
            if (data.thumbnail_url) setVimeoThumbnail(data.thumbnail_url);
            
            // Extract the secure iframe src that Vimeo generates for private/unlisted videos
            if (data.html) {
              const srcMatch = data.html.match(/src="([^"]+)"/);
              if (srcMatch && srcMatch[1]) {
                let secureUrl = srcMatch[1];
                secureUrl += (secureUrl.includes('?') ? '&' : '?') + "api=1&controls=0&muted=0&loop=1&title=0&byline=0&portrait=0&transparent=1&playsinline=1";
                setEmbedUrl(secureUrl);
              }
            }
          }
        })
        .catch((err) => console.error("oEmbed Fetch Error:", err));
    }
  }, [item.vimeoUrl]);

  // Bind the API directly to the physical iframe once we have the secure URL
  useEffect(() => {
    if (!iframeRef.current || !embedUrl) return;

    const vimeoPlayer = new Player(iframeRef.current);
    setPlayer(vimeoPlayer);
    
    vimeoPlayer.on('play', () => {
      setIsPlaying(true);
      setShowThumbnail(false);
    });
    
    vimeoPlayer.on('pause', () => setIsPlaying(false));

    return () => {
      vimeoPlayer.destroy().catch(() => {});
    };
  }, [embedUrl]);

  // BULLETPROOF PROGRESS BAR: Actively polls the player for time instead of waiting for events
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && player) {
      interval = setInterval(async () => {
        try {
          const time = await player.getCurrentTime();
          const dur = await player.getDuration();
          if (dur > 0) {
            setCurrentTime(time);
            setDuration(dur);
            setPlayed(time / dur);
            if (time > 0.1) setShowThumbnail(false); // Failsafe cover drop
          }
        } catch (e) {
          // Ignore polling errors during load
        }
      }, 250); // Checks 4 times a second for smooth bar movement
    }
    return () => clearInterval(interval);
  }, [isPlaying, player]);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const togglePlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!player) return;

    try {
      if (isPlaying) {
        setIsPlaying(false); 
        await player.pause();
      } else {
        setIsPlaying(true); 
        setShowThumbnail(false); 
        
        await player.setMuted(isMuted);
        await player.setVolume(isMuted ? 0 : 1);
        
        await player.play();
      }
    } catch (err) {
      console.error("Play error:", err);
      setIsPlaying(false);
    }
  };

  const toggleMute = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!player) return;

    if (isMuted) {
      setIsMuted(false); 
      await player.setVolume(1);
      await player.setMuted(false);
    } else {
      setIsMuted(true); 
      await player.setVolume(0);
      await player.setMuted(true);
    }
  };

  const toggleFullscreen = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!document.fullscreenElement) {
      await containerRef.current?.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const handleSeek = async (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!player) return;
    
    const bounds = e.currentTarget.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - bounds.left) / bounds.width));
    
    setPlayed(percent); 

    try {
      let dur = duration;
      if (!dur || dur === 0) {
        dur = await player.getDuration();
        setDuration(dur);
      }
      const targetTime = percent * dur;
      setCurrentTime(targetTime);
      await player.setCurrentTime(targetTime);
    } catch (err) {
      console.error("Seek error:", err);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative shadow-lg group bg-[#0A0A0A] border border-white/5 rounded-sm overflow-hidden transition-all duration-300 w-full hover:border-white/20 flex items-center justify-center cursor-none bg-black"
      style={{ aspectRatio: isFullscreen ? 'auto' : cardAspectRatio }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Authorized Native Iframe */}
      <div className="absolute inset-0 z-0 bg-black overflow-hidden flex items-center justify-center pointer-events-none">
        {embedUrl && (
          <iframe
            ref={iframeRef}
            src={embedUrl}
            className="absolute inset-0 w-[120%] h-[120%] -translate-x-1/2 left-1/2 -translate-y-1/2 top-1/2 pointer-events-none"
            allow="autoplay; fullscreen; picture-in-picture"
            title={item.title}
          />
        )}
      </div>

      {/* Thumbnail Cover */}
      <div
        className="absolute inset-0 z-[1] bg-cover bg-center transition-opacity duration-300 pointer-events-none"
        style={{
          backgroundImage: vimeoThumbnail ? `url(${vimeoThumbnail})` : 'none',
          opacity: showThumbnail ? 1 : 0
        }}
      />

      {/* Invisible Click Overlay */}
      <div 
        className="absolute inset-0 z-[2] cursor-none click-overlay" 
        onClick={togglePlay} 
      />

      {/* Center Play Button */}
      <div className={`absolute inset-0 z-[3] flex items-center justify-center pointer-events-none transition-all duration-300 ${!isPlaying ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
        <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-2xl">
          <Play className="w-6 h-6 text-white pl-1" fill="white" />
        </div>
      </div>

      {/* Custom Bottom Control Bar */}
      <div className={`absolute inset-0 z-[4] pointer-events-none flex flex-col justify-end transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/90 to-transparent pointer-events-none" />

        <div className="relative p-4 sm:p-6 flex flex-col gap-3 pointer-events-auto">
          {/* Progress Scrubber */}
          <div
            className="w-full h-1.5 bg-white/20 rounded-full cursor-pointer hover:h-2 transition-all relative overflow-hidden"
            onClick={handleSeek}
          >
            <div 
              className="absolute top-0 left-0 h-full bg-white rounded-full pointer-events-none" 
              style={{ width: `${played * 100}%` }} 
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={togglePlay} className="text-white/70 hover:text-white transition-colors p-1">
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              <button onClick={toggleMute} className="text-white/70 hover:text-white transition-colors p-1">
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              
              {/* Timestamp Indicator */}
              <span className="text-white/50 text-[11px] font-mono tracking-widest pointer-events-none select-none ml-1">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <button onClick={toggleFullscreen} className="text-white/70 hover:text-white transition-colors p-1">
              {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState<"motion" | "ugc">("motion");
  const currentVideos = activeTab === "motion" ? motionVideos : ugcVideos;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#FAFAFA] font-sans selection:bg-white/20 relative overflow-hidden flex flex-col cursor-none">
      <CustomCursor />
      <div
        className="absolute inset-0 z-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <main className="max-w-6xl mx-auto px-6 md:px-12 py-12 lg:py-24 flex-grow flex flex-col items-center relative z-10 w-full">
        <div className="w-full flex justify-between items-center mb-16 lg:mb-24">
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tighter uppercase">Abir Hassan</span>
            <span className="text-[10px] tracking-[0.3em] text-[#666] uppercase -mt-1">Creative Work</span>
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="flex items-center gap-3"
          >
            <span className="w-2 h-2 bg-[#00FF41] animate-pulse"></span>
            <span className="text-[10px] tracking-[0.2em] font-medium uppercase hidden sm:block">Available for freelance</span>
          </motion.div>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-left md:text-center mb-16 lg:mb-24 max-w-4xl w-full"
        >
          <h1 className="text-5xl md:text-7xl lg:text-[5.5rem] font-bold tracking-tighter leading-[0.9] mb-8 uppercase">
            Elevating brands through{" "}
            <span className="inline-flex relative align-bottom pb-1">
              <span className="text-transparent relative z-10" style={{ WebkitTextStroke: '1px rgba(255,255,255,0.2)' }}>motion</span>
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 z-0 pointer-events-none text-transparent bg-clip-text pb-1"
                style={{ 
                  backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.6) 1px, transparent 1px)", 
                  backgroundSize: "6px 6px" 
                }}
                animate={{ backgroundPosition: ["0px 0px", "60px 60px"] }}
                transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
              >
                motion
              </motion.span>
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 z-20 pointer-events-none text-transparent bg-clip-text pb-1 bg-[linear-gradient(110deg,transparent,30%,rgba(255,255,255,0.8),45%,#fff,55%,rgba(255,255,255,0.8),70%,transparent)]"
                style={{ backgroundSize: "300% 100%" }}
                animate={{ backgroundPosition: ["200% 0%", "-100% 0%"] }}
                transition={{ repeat: Infinity, duration: 3.5, ease: "linear" }}
              >
                motion
              </motion.span>
            </span>{" "}
            <span className="italic text-white align-baseline">&amp; content.</span>
          </h1>
        </motion.section>

        <div className="sticky top-8 z-50 mb-16 inline-flex items-center p-1 bg-white/[0.03] border border-white/10 rounded-full backdrop-blur-xl">
          {(["motion", "ugc"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`relative px-8 py-2.5 rounded-full text-xs font-bold tracking-wide transition-all z-10 ${
                activeTab === tab ? "text-black" : "text-white/40 hover:text-white"
              }`}
            >
              {tab === "motion" ? "Motion Design" : "UGC Content"}
              {activeTab === tab && (
                <motion.div
                  layoutId="active-tab-highlight"
                  className="absolute inset-0 bg-white rounded-full -z-10"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          ))}
        </div>

        <section className="w-full flex-grow">
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
            <AnimatePresence mode="popLayout">
              {currentVideos.map((video, index) => (
                <motion.div
                  key={video.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ duration: 0.4, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  className="group"
                >
                  <VideoCard item={video} />
                  <div className="flex justify-between items-start mt-4">
                    <div>
                      <h3 className="text-sm font-medium tracking-tight mb-1 group-hover:text-white text-[#FAFAFA] transition-colors uppercase">
                        {video.title}
                      </h3>
                      <p className="text-[10px] text-white/40 tracking-widest uppercase">
                        {video.tags.join(" / ")}
                      </p>
                    </div>
                    <span className="text-[10px] text-white/20 font-mono italic">
                      [{(index + 1).toString().padStart(2, "0")}]
                    </span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </section>
      </main>

      <footer className="w-full mt-12 py-8 border-t border-white/5 bg-[#0A0A0A] relative z-20">
        <div className="max-w-6xl mx-auto px-6 md:px-12 flex flex-col justify-center items-center gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <span className="text-sm font-light tracking-tight text-white/60 italic">Ready to start something?</span>
            <a href="mailto:freelancerabirhassan@gmail.com" className="text-sm font-bold tracking-tighter hover:text-white/70 underline underline-offset-8 transition-colors">
              freelancerabirhassan@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}