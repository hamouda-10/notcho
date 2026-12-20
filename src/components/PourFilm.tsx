import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  E1,
  E2,
  INGREDIENT_TAGS,
  MP4BOX_WORKER_URL,
  POUR_VIDEO_URL,
  S,
  SCENE_STILLS,
  TOTAL_FRAMES,
  higgsWebp,
  lerpTable,
  tallProgressToFrame,
} from '../data/filmData';

interface PourFilmProps {
  bagCount: number;
  onOpenBag: () => void;
}

const WORKER_CODE = `
importScripts('${MP4BOX_WORKER_URL}');

let aborted = false;
self.onmessage = async (ev) => {
  if (ev.data && ev.data.type === 'abort') {
    aborted = true;
    return;
  }
  const { url, width, height } = ev.data;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buffer = await res.arrayBuffer();
    if (aborted) return;

    const mp4file = MP4Box.createFile();
    let videoTrack = null;
    const allSamples = [];

    await new Promise((resolve, reject) => {
      mp4file.onError = (e) => reject(new Error(String(e)));
      mp4file.onReady = (info) => {
        if (!info.videoTracks || !info.videoTracks.length) {
          reject(new Error('No video track'));
          return;
        }
        videoTrack = info.videoTracks[0];
        mp4file.setExtractionOptions(videoTrack.id, null, { nbSamples: 500 });
        mp4file.start();
      };
      mp4file.onSamples = (_id, _user, samples) => {
        for (let i = 0; i < samples.length; i++) {
          allSamples.push(samples[i]);
        }
        if (videoTrack && allSamples.length >= videoTrack.nb_samples) {
          resolve();
        }
      };
      buffer.fileStart = 0;
      mp4file.appendBuffer(buffer);
      mp4file.flush();
      setTimeout(() => {
        if (allSamples.length > 0) resolve();
        else reject(new Error('Demux timeout'));
      }, 15000);
    });

    if (aborted) return;

    // Extract avcC description bytes (first 8 bytes removed)
    const trak = mp4file.getTrackById(videoTrack.id);
    const entry = trak.mdia.minf.stbl.stsd.entries[0];
    const box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C;
    let description;
    if (box) {
      const stream = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
      box.write(stream);
      description = new Uint8Array(stream.buffer, 8);
    }

    // Map sorted CTS to 1-based frame index
    const ctsList = Array.from(new Set(allSamples.map((s) => s.cts))).sort((a, b) => a - b);
    const ctsToIndex = new Map();
    for (let i = 0; i < ctsList.length; i++) {
      ctsToIndex.set(ctsList[i], i + 1);
    }

    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', { alpha: false });
    let pendingBlobs = 0;

    const decoder = new VideoDecoder({
      output: (videoFrame) => {
        if (aborted) {
          videoFrame.close();
          return;
        }
        const targetIdx =
          ctsToIndex.get(Math.round((videoFrame.timestamp * videoTrack.timescale) / 1e6)) ||
          nearestCtsIndex(ctsList, videoFrame.timestamp, videoTrack.timescale);
        ctx.drawImage(videoFrame, 0, 0, width, height);
        videoFrame.close();
        pendingBlobs++;
        canvas
          .convertToBlob({ type: 'image/jpeg', quality: 0.9 })
          .then((blob) => {
            pendingBlobs--;
            if (!aborted) {
              self.postMessage({ type: 'frame', idx: targetIdx, blob });
            }
          })
          .catch(() => {
            pendingBlobs--;
          });
      },
      error: (err) => {
        self.postMessage({ type: 'error', message: String(err) });
      },
    });

    function nearestCtsIndex(sorted, timestampUs, timescale) {
      const targetCts = (timestampUs * timescale) / 1e6;
      let bestI = 0;
      let bestD = Infinity;
      for (let i = 0; i < sorted.length; i++) {
        const d = Math.abs(sorted[i] - targetCts);
        if (d < bestD) {
          bestD = d;
          bestI = i;
        }
      }
      return bestI + 1;
    }

    const config = {
      codec: videoTrack.codec,
      codedWidth: videoTrack.video.width,
      codedHeight: videoTrack.video.height,
    };
    if (description) config.description = description;
    decoder.configure(config);

    for (let i = 0; i < allSamples.length; i++) {
      if (aborted) break;
      while ((decoder.decodeQueueSize > 6 || pendingBlobs > 6) && !aborted) {
        await new Promise((r) => setTimeout(r, 12));
      }
      const sample = allSamples[i];
      decoder.decode(
        new EncodedVideoChunk({
          type: sample.is_sync ? 'key' : 'delta',
          timestamp: (1e6 * sample.cts) / sample.timescale,
          duration: (1e6 * sample.duration) / sample.timescale,
          data: sample.data,
        })
      );
    }

    if (!aborted) {
      await decoder.flush();
      decoder.close();
      self.postMessage({ type: 'done' });
    }
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err) });
  }
};
`;

const RED_HEX = '#9B1013';
const BUTTER_HEX = '#FDE9AE';

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export default function PourFilm({ bagCount, onOpenBag }: PourFilmProps) {
  const trackRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const b1Ref = useRef<HTMLElement | null>(null);
  const b2Ref = useRef<HTMLElement | null>(null);
  const b3Ref = useRef<HTMLElement | null>(null);
  const tagsRef = useRef<HTMLUListElement | null>(null);

  const [onButter, setOnButter] = useState(false);
  const [showCue, setShowCue] = useState(true);
  const [tagsOn, setTagsOn] = useState(false);
  const [scrubEnabled, setScrubEnabled] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canScrub =
      !prefersReduced &&
      typeof window !== 'undefined' &&
      'VideoDecoder' in window &&
      'OffscreenCanvas' in window;

    if (!canScrub) {
      document.documentElement.classList.remove('scrub');
      setScrubEnabled(false);
      return;
    }

    document.documentElement.classList.add('scrub');
    setScrubEnabled(true);

    const frames: Array<HTMLImageElement | null> = new Array(TOTAL_FRAMES + 1).fill(null);
    const objectUrls: string[] = [];
    let disposed = false;

    // Immediately load scene 1 keyframe as frame 1
    const posterImg = new Image();
    posterImg.crossOrigin = 'anonymous';
    posterImg.referrerPolicy = 'no-referrer';
    posterImg.onload = () => {
      if (!disposed && !frames[1]) {
        frames[1] = posterImg;
        dirty = true;
      }
    };
    posterImg.onerror = () => {
      if (!disposed && posterImg.src !== SCENE_STILLS.jar) {
        posterImg.src = SCENE_STILLS.jar;
      }
    };
    posterImg.src = higgsWebp(SCENE_STILLS.jar);

    // Preload scene 2 & 3 fallback images just in case decode fails
    const fallbackS2 = new Image();
    fallbackS2.crossOrigin = 'anonymous';
    fallbackS2.referrerPolicy = 'no-referrer';
    fallbackS2.src = SCENE_STILLS.spiral;
    const fallbackS3 = new Image();
    fallbackS3.crossOrigin = 'anonymous';
    fallbackS3.referrerPolicy = 'no-referrer';
    fallbackS3.src = SCENE_STILLS.bowl;

    // Start frame decoder worker
    const smallScreen = window.innerWidth < 600;
    const workerBlob = new Blob([WORKER_CODE], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(workerBlob);
    const worker = new Worker(workerUrl);

    worker.onmessage = (ev) => {
      if (disposed) return;
      const msg = ev.data;
      if (msg.type === 'frame' && msg.blob) {
        const idx = clamp(Math.round(msg.idx), 1, TOTAL_FRAMES);
        const url = URL.createObjectURL(msg.blob);
        objectUrls.push(url);
        const img = new Image();
        img.onload = () => {
          if (!disposed) {
            frames[idx] = img;
            dirty = true;
          }
        };
        img.src = url;
      } else if (msg.type === 'error') {
        // Fallback: use keyframes at frames 1, 97, 193 if decoder fails
        if (!frames[1] && posterImg.complete && posterImg.naturalWidth) frames[1] = posterImg;
        if (!frames[97] && fallbackS2.complete && fallbackS2.naturalWidth) frames[97] = fallbackS2;
        if (!frames[193] && fallbackS3.complete && fallbackS3.naturalWidth) frames[193] = fallbackS3;
        dirty = true;
      }
    };

    worker.postMessage({
      url: POUR_VIDEO_URL,
      width: smallScreen ? 960 : 1600,
      height: smallScreen ? 540 : 900,
    });

    function getNearestFrame(targetOneBased: number): HTMLImageElement | null {
      const idx = clamp(Math.round(targetOneBased), 1, TOTAL_FRAMES);
      if (frames[idx]) return frames[idx];
      for (let d = 1; d < TOTAL_FRAMES; d++) {
        if (idx - d >= 1 && frames[idx - d]) return frames[idx - d];
        if (idx + d <= TOTAL_FRAMES && frames[idx + d]) return frames[idx + d];
      }
      return null;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let cur = 0;
    let goal = 0;
    let lastDrawnCur = -1;
    let dirty = true;
    let lastOnButter = false;
    let lastTagsOn = false;
    let lastShowCue = true;

    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null;

    function measureProgress(): number {
      const track = trackRef.current;
      const stage = stageRef.current;
      if (!track || !stage) return 0;
      const rect = track.getBoundingClientRect();
      const maxScroll = Math.max(1, track.offsetHeight - stage.offsetHeight);
      return clamp(-rect.top / maxScroll, 0, 1);
    }

    function sizeCanvas(): { W: number; H: number } {
      const stage = stageRef.current;
      const W = stage ? stage.clientWidth : window.innerWidth;
      const H = stage ? stage.clientHeight : window.innerHeight;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const tw = Math.round(W * dpr);
        const th = Math.round(H * dpr);
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
          dirty = true;
        }
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return { W, H };
    }

    function renderFrame(now: number) {
      if (disposed) return;
      const dt = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;

      const { W, H } = sizeCanvas();
      const tall = W / Math.max(1, H) <= 1.5;
      const p = measureProgress();
      goal = tall ? tallProgressToFrame(p) : p * 192;

      const alpha = 1 - Math.exp(-dt / 85);
      cur += (goal - cur) * alpha;
      if (Math.abs(goal - cur) < 0.05) cur = goal;

      const nextShowCue = p < 0.03;
      if (nextShowCue !== lastShowCue) {
        lastShowCue = nextShowCue;
        setShowCue(nextShowCue);
      }

      if (dirty || Math.abs(cur - lastDrawnCur) > 0.001) {
        dirty = false;
        lastDrawnCur = cur;

        const img = getNearestFrame(cur + 1);
        const e1 = lerpTable(E1, cur);
        const e2 = lerpTable(E2, cur);
        const sVal = lerpTable(S, cur);

        if (ctx && canvas) {
          if (!tall) {
            // Wide screen: 16:9 cover-fit, RIGHT edge kept
            const aspect = 16 / 9;
            let drawW = W;
            let drawH = W / aspect;
            if (drawH < H) {
              drawH = H;
              drawW = H * aspect;
            }
            const dx = W - drawW; // right edge aligned
            const dy = (H - drawH) * 0.5;

            // Fill base band color behind image edges
            ctx.fillStyle = e1 < 0 && e2 > 1 ? BUTTER_HEX : RED_HEX;
            ctx.fillRect(0, 0, W, H);
            if (e1 > 0 && e1 < 1) {
              ctx.fillStyle = RED_HEX;
              ctx.fillRect(0, 0, W, dy + e1 * drawH);
              ctx.fillStyle = BUTTER_HEX;
              ctx.fillRect(0, dy + e1 * drawH, W, H);
            } else if (e2 > 0 && e2 < 1) {
              ctx.fillStyle = BUTTER_HEX;
              ctx.fillRect(0, 0, W, dy + e2 * drawH);
              ctx.fillStyle = RED_HEX;
              ctx.fillRect(0, dy + e2 * drawH, W, H);
            }

            if (img && img.naturalWidth) {
              ctx.drawImage(img, dx, dy, drawW, drawH);
            }

            const e1Px = dy + e1 * drawH;
            const e2Px = dy + e2 * drawH;

            // Nav colour switch at 46px
            const nextOnButter = e1Px < 46 && e2Px > 46;
            if (nextOnButter !== lastOnButter) {
              lastOnButter = nextOnButter;
              setOnButter(nextOnButter);
            }

            // Three beats ride with the picture
            const beats: Array<{ el: HTMLElement | null; centre: number }> = [
              { el: b1Ref.current, centre: 0.5 },
              { el: b2Ref.current, centre: 1.95 },
              { el: b3Ref.current, centre: S[192] + 0.46 },
            ];
            for (const b of beats) {
              if (!b.el) continue;
              const y = dy + (b.centre - sVal) * drawH;
              const bh = b.el.offsetHeight || 200;
              const opacity = clamp((y / Math.max(1, H) - 0.2) / 0.14, 0, 1);
              b.el.style.clipPath = 'none';
              b.el.style.transform = `translate3d(0, ${y - bh * 0.5}px, 0)`;
              b.el.style.opacity = String(opacity);
              b.el.style.visibility = opacity <= 0.005 ? 'hidden' : 'visible';
            }

            // Tags anchored to frame 97 (S[96])
            const tagsEl = tagsRef.current;
            if (tagsEl) {
              const tagsShiftY = dy + (S[96] - sVal) * drawH;
              tagsEl.style.transform = `translate3d(${dx}px, ${tagsShiftY}px, 0)`;
              const items = tagsEl.querySelectorAll<HTMLLIElement>('.tag');
              items.forEach((li, i) => {
                const t = INGREDIENT_TAGS[i];
                if (!t) return;
                const tx = t.x * drawW;
                const ty = t.y * drawH;
                const lw = t.line * drawW;
                li.style.setProperty('--tx', `${tx}px`);
                li.style.setProperty('--ty', `${ty}px`);
                li.style.setProperty('--lw', `${lw}px`);
              });
            }

            const nextTagsOn = cur >= 82 && cur <= 130;
            if (nextTagsOn !== lastTagsOn) {
              lastTagsOn = nextTagsOn;
              setTagsOn(nextTagsOn);
            }
          } else {
            // Tall screen: video in lower 63%, upper 37% filled with extended band colors
            const videoTop = H * 0.37;
            const videoH = H * 0.63;
            const aspect = 16 / 9;
            let drawW = W;
            let drawH = W / aspect;
            if (drawH < videoH) {
              drawH = videoH;
              drawW = videoH * aspect;
            }
            // Centered on stream at 64.5% of frame width
            const dx = clamp(W * 0.5 - 0.645 * drawW, W - drawW, 0);
            const dy = videoTop + (videoH - drawH) * 0.5;

            // Band edge positions inside screen coordinates, extending past top over 11 frames after 85 and 171
            let topBandEnd1 = dy + e1 * drawH;
            if (cur >= 85) {
              const t1 = clamp((cur - 85) / 11, 0, 1);
              topBandEnd1 = videoTop * (1 - t1);
            } else if (e1 > 0) {
              topBandEnd1 = Math.max(videoTop, dy + e1 * drawH);
            }

            let topBandEnd2 = dy + e2 * drawH;
            if (cur >= 171) {
              const t2 = clamp((cur - 171) / 11, 0, 1);
              topBandEnd2 = videoTop * (1 - t2);
            } else if (e2 > 0) {
              topBandEnd2 = Math.max(videoTop, dy + e2 * drawH);
            }

            // Determine active upper color
            const topZone1 = topBandEnd1; // red above topZone1
            const topZone2 = topBandEnd2; // butter between topZone1 and topZone2, red below topZone2

            ctx.fillStyle = RED_HEX;
            ctx.fillRect(0, 0, W, H);
            if (topZone1 < H && topZone2 > 0) {
              const yStart = Math.max(0, topZone1);
              const yEnd = Math.min(H, topZone2);
              if (yEnd > yStart) {
                ctx.fillStyle = BUTTER_HEX;
                ctx.fillRect(0, yStart, W, yEnd - yStart);
              }
            }

            // Draw video in lower 63%
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, videoTop, W, videoH);
            ctx.clip();
            if (img && img.naturalWidth) {
              ctx.drawImage(img, dx, dy, drawW, drawH);
            }
            // Soft top 24% blend into band colour
            const fadeH = videoH * 0.24;
            const upperColor =
              topZone1 >= videoTop + 2
                ? RED_HEX
                : topZone2 >= videoTop + 2
                ? BUTTER_HEX
                : RED_HEX;
            const grad = ctx.createLinearGradient(0, videoTop, 0, videoTop + fadeH);
            grad.addColorStop(0, upperColor);
            grad.addColorStop(1, upperColor === RED_HEX ? 'rgba(155,16,19,0)' : 'rgba(253,233,174,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, videoTop, W, fadeH);
            ctx.restore();

            // Nav switch at 46px
            const nextOnButter = topZone1 < 46 && topZone2 > 46;
            if (nextOnButter !== lastOnButter) {
              lastOnButter = nextOnButter;
              setOnButter(nextOnButter);
            }

            // Clip each beat to its colour band so the passing edge wipes one into the next
            const beatTop = 66;
            const beatBottom = H * 0.42;
            const beatH = Math.max(1, beatBottom - beatTop);

            const clipBeat = (el: HTMLElement | null, bandTop: number, bandBottom: number) => {
              if (!el) return;
              el.style.transform = 'none';
              el.style.opacity = '1';
              const cTop = clamp(bandTop - beatTop, 0, beatH);
              const cBot = clamp(beatBottom - bandBottom, 0, beatH);
              if (cTop + cBot >= beatH - 1) {
                el.style.visibility = 'hidden';
                el.style.clipPath = `inset(0 0 ${beatH}px 0)`;
              } else {
                el.style.visibility = 'visible';
                el.style.clipPath = `inset(${cTop}px 0 ${cBot}px 0)`;
              }
            };

            clipBeat(b1Ref.current, -1000, topZone1);
            clipBeat(b2Ref.current, topZone1, topZone2);
            clipBeat(b3Ref.current, topZone2, H + 1000);

            if (lastTagsOn) {
              lastTagsOn = false;
              setTagsOn(false);
            }
          }
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    }

    const onResize = () => {
      dirty = true;
    };
    window.addEventListener('resize', onResize);
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      try {
        worker.postMessage({ type: 'abort' });
        worker.terminate();
      } catch {
        // ignore
      }
      URL.revokeObjectURL(workerUrl);
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  return (
    <header ref={trackRef} className="track" id="top">
      <div ref={stageRef} className="stage">
        <canvas
          ref={canvasRef}
          className="pour-canvas"
          role="img"
          aria-label="فيلم تفاعلي لسكبة صوص الزبدة السوداني من برطمان زجاجي، مروراً بحلزون السباغيتي والفول السوداني والفلفل الحار، وصولاً إلى طبق المكرونة"
        />

        {/* Top navigation (switches between butter and red as band edge passes) */}
        <nav
          ref={navRef}
          className={`film-nav ${onButter ? 'on-butter' : ''}`}
          aria-label="التنقل الرئيسي"
        >
          <a href="#top" className="film-nav-brand">
            نوتشو
          </a>

          <div className="film-nav-links">
            <a href="#shop" className="film-nav-link">
              الباستا
            </a>
            <a href="#catalog" className="film-nav-link hide-xs">
              المنتجات
            </a>
            <a href="#cook" className="film-nav-link">
              التحضير
            </a>
          </div>

          <button
            type="button"
            className="film-nav-bag tabular-nums"
            onClick={onOpenBag}
            aria-label={`فتح السلة، ${bagCount} منتجات`}
          >
            السلة ({bagCount})
          </button>
        </nav>

        {/* Beat 1 */}
        <section ref={b1Ref} className="beat b1" aria-label="اتبع السكبة">
          {!scrubEnabled && (
            <img
              src={SCENE_STILLS.jar}
              alt="برطمان صوص الزبدة السوداني ينسكب ببطء"
              className="beat-bg"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="beat-inner">
            <h1>
              اتبع
              <br />
              السكبة.
            </h1>
            <p>مكرونة بالزبدة السوداني. الحكاية كلها تبدأ ببرطمان وشوية صبر.</p>
          </div>
        </section>

        {/* Beat 2 */}
        <section ref={b2Ref} className="beat b2" aria-label="النكهات">
          {!scrubEnabled && (
            <img
              src={SCENE_STILLS.spiral}
              alt="سباغيتي تسبح مع الفول السوداني المحمّص والفلفل الحار والملح البحري"
              className="beat-bg"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="beat-inner">
            <h2>
              تلمّ حولها
              <br />
              أحلى
              <br />
              النكهات.
            </h2>
            <p>فول سوداني محمّص، فلفل كالابريا الحار، ثوم وملح بحري.</p>
          </div>
        </section>

        {/* Ingredient callout tags (wide scrub only) */}
        <ul
          ref={tagsRef}
          className={`tags ${tagsOn ? 'is-on' : ''}`}
          aria-hidden="true"
        >
          {INGREDIENT_TAGS.map((tag, i) => (
            <li key={i} className="tag">
              <span className="tag-line" />
              <span className="tag-label">
                {tag.label.split('\n').map((line, idx) => (
                  <span key={idx} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>

        {/* Beat 3 */}
        <section ref={b3Ref} className="beat b3" aria-label="ثم تهبط">
          {!scrubEnabled && (
            <img
              src={SCENE_STILLS.bowl}
              alt="طبق مكرونة جاهز تغمره صلصة الزبدة السوداني"
              className="beat-bg"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="beat-inner">
            <h2>
              وبعدها
              <br />
              تهبط.
            </h2>
            <p>فوق مكرونة مشكّلة بالبرونز، جاهزة في تسع دقايق بالظبط بعد ما تجوع.</p>
            <div className="beat-cta">
              <a href="#shop" className="btn">
                تسوق الباستا
              </a>
            </div>
          </div>
        </section>

        {/* Quiet scroll cue */}
        {scrubEnabled && (
          <div className={`scroll-cue ${showCue ? '' : 'hidden-cue'}`} aria-hidden="true">
            <span>انزل لتتبع السكبة</span>
            <ChevronDown className="w-4 h-4" />
          </div>
        )}
      </div>
    </header>
  );
}
