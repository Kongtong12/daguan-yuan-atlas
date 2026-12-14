// Keep decoded video separate from the WebGL texture that was last presented.
// If a frame is late the previous upload remains valid, even at a loop seam.
export function reel(name, gl) {
  if (!name) return null;
  const video = document.createElement("video");
  if (!video.canPlayType("video/webm; codecs=vp9")) return null;
  video.muted = true;
  video.playsInline = true;
  // All clips have a continuous, pre-blended boundary in the media itself.
  video.loop = true;
  video.preload = "auto";
  video.dataset.movie = name;
  video.setAttribute("aria-hidden", "true");
  video.tabIndex = -1;
  document.body.append(video);
  let texture,
    dead = false,
    failed = false,
    frame = -1;
  const ready = new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, 6500);
    video.onloadeddata = done;
    video.onerror = () => {
      failed = true;
      done();
    };
    video.src = "./movies/" + name + ".webm";
    video.load();
  });
  return {
    video,
    ready,
    async play() {
      if (dead || failed) return false;
      if (!video.paused) return true;
      try {
        await video.play();
        return !dead;
      } catch {
        return false;
      }
    },
    pause() {
      video.pause();
    },
    picture() {
      if (dead || failed || video.readyState < 2) return texture;
      if (!gl) return video;
      const t = gl.TEXTURE_2D;
      const count =
        video.getVideoPlaybackQuality?.().totalVideoFrames || video.currentTime;
      if (!texture) {
        texture = gl.createTexture();
        gl.bindTexture(t, texture);
        for (const coord of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
          gl.texParameteri(t, coord, gl.CLAMP_TO_EDGE);
        gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      }
      if (frame !== count) {
        gl.bindTexture(t, texture);
        gl.texImage2D(t, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        frame = count;
      }
      return texture;
    },
    dispose() {
      dead = true;
      video.pause();
      video.onloadeddata = video.onerror = null;
      video.removeAttribute("src");
      video.load();
      video.remove();
      if (texture && gl) gl.deleteTexture(texture);
      texture = null;
    },
  };
}
