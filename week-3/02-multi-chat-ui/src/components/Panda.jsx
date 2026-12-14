import React, { useEffect, useRef, useState } from "react";

// A small SVG panda that keeps you company while you chat.
// mood: "idle" | "listening" | "thinking" | "happy" | "sad"
const LINES = {
  idle: ["Ask me anything about code! 🎋", "*munch munch* bamboo break…", "I'm right here if you need me.", "Psst… try asking about closures!"],
  listening: ["Ooh, what are we asking? 👀", "I'm listening…", "Take your time!"],
  thinking: ["Hmm, let me think", "Thinking really hard", "Consulting my bamboo notes"],
  happy: ["Yay! Got an answer ✨", "Here you go! 🐾", "That was fun!"],
  sad: ["Oh no… that didn't work. Try again?", "Something went wrong 😢"],
  petted: ["Hehe, that tickles! 💕", "Again! Again!", "Best friend ✨"],
  eating: ["*nom nom nom* 🎋", "Bamboo break! *crunch*", "Mmm… snack time 🎋"],
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export default function Panda({ mood = "idle" }) {
  const [petted, setPetted] = useState(0); // bumps to restart the hearts animation
  const [hidden, setHidden] = useState(false);
  const [line, setLine] = useState(() => pick(LINES.idle));
  const [showBubble, setShowBubble] = useState(true);
  const [eating, setEating] = useState(false);
  const ref = useRef(null);
  const face = petted && Date.now() - petted < 1600 ? "petted" : mood === "idle" && eating ? "eating" : mood;

  // Snack time: while idle, eat bamboo shortly after appearing and then every ~12 s.
  useEffect(() => {
    if (mood !== "idle") {
      setEating(false);
      return;
    }
    let stop;
    const eat = () => {
      setEating(true);
      stop = setTimeout(() => setEating(false), 3600);
    };
    const first = setTimeout(eat, 2500);
    const every = setInterval(eat, 12000);
    return () => { clearTimeout(first); clearInterval(every); clearTimeout(stop); };
  }, [mood]);

  // New line whenever the mood changes; idle chatter fades out after a few seconds.
  useEffect(() => {
    setLine(pick(LINES[face]));
    setShowBubble(true);
    if (face !== "idle" && face !== "eating") return;
    const t = setTimeout(() => setShowBubble(false), face === "eating" ? 3400 : 4500);
    return () => clearTimeout(t);
  }, [face]);

  // Occasional idle chatter.
  useEffect(() => {
    if (mood !== "idle") return;
    const t = setInterval(() => {
      setLine(pick(LINES.idle));
      setShowBubble(true);
      setTimeout(() => setShowBubble(false), 4000);
    }, 16000);
    return () => clearInterval(t);
  }, [mood]);

  // Pupils follow the cursor (max 2.5px).
  useEffect(() => {
    function onMove(e) {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.4);
      const d = Math.hypot(dx, dy) || 1;
      el.style.setProperty("--px", `${(dx / d) * 2.5}px`);
      el.style.setProperty("--py", `${(dy / d) * 2.5}px`);
    }
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    if (!petted) return;
    const t = setTimeout(() => setPetted(0), 1700);
    return () => clearTimeout(t);
  }, [petted]);

  if (hidden) {
    return (
      <button className="panda-peek" onClick={() => setHidden(false)} title="Bring the panda back" aria-label="Show panda">
        🐼
      </button>
    );
  }

  const happyFace = face === "happy" || face === "petted" || face === "eating";
  const munching = face === "eating";
  return (
    <div className={`panda-pet mood-${face}`} ref={ref}>
      <div className={`panda-bubble ${showBubble ? "show" : ""}`} key={line}>
        {line}
        {face === "thinking" && <span className="think-dots"><i /><i /><i /></span>}
      </div>
      <button className="panda-hide" onClick={() => setHidden(true)} aria-label="Hide panda" title="Hide panda">×</button>
      {(face === "happy" || face === "petted") && (
        <div className="hearts" key={`h${petted}${face}`} aria-hidden="true">
          <span>💗</span><span>✨</span><span>💕</span>
        </div>
      )}
      <svg
        className="panda-svg"
        viewBox="0 0 140 150"
        role="img"
        aria-label={`Panda companion, feeling ${face}`}
        onClick={() => setPetted(Date.now())}
      >
        <ellipse className="panda-shadow" cx="70" cy="144" rx="36" ry="5" />
        <g className="panda-body">
          {/* bamboo */}
          {!munching && <g className="bamboo">
            <rect x="18" y="70" width="7" height="66" rx="3" fill="#7cc576" />
            <rect x="18" y="92" width="7" height="3" fill="#5ea85a" />
            <rect x="18" y="114" width="7" height="3" fill="#5ea85a" />
            <path d="M22 72 C10 64 6 58 8 52 C16 56 20 62 22 72Z" fill="#8fd488" />
            <path d="M23 80 C32 70 38 68 42 70 C38 76 32 80 23 80Z" fill="#8fd488" />
          </g>}
          <ellipse cx="70" cy="112" rx="38" ry="31" fill="#fff" stroke="#e7e7ee" strokeWidth="1.5" />
          <ellipse cx="70" cy="118" rx="22" ry="17" fill="#f6f6fa" />
          <ellipse cx="49" cy="137" rx="14" ry="8.5" fill="#22232b" />
          <ellipse cx="91" cy="137" rx="14" ry="8.5" fill="#22232b" />
          {!munching && <g className="arm-left"><ellipse cx="34" cy="106" rx="10" ry="17" transform="rotate(25 34 106)" fill="#22232b" /></g>}
          <g className="arm-right"><ellipse cx="106" cy="106" rx="10" ry="17" transform="rotate(-25 106 106)" fill="#22232b" /></g>
        </g>
        <g className="panda-head">
          <circle className="ear ear-left" cx="36" cy="32" r="15" fill="#22232b" />
          <circle className="ear ear-right" cx="104" cy="32" r="15" fill="#22232b" />
          <ellipse cx="70" cy="62" rx="44" ry="37" fill="#fff" stroke="#e7e7ee" strokeWidth="1.5" />
          <g><ellipse cx="51" cy="61" rx="11.5" ry="14.5" transform="rotate(-28 51 61)" fill="#22232b" /></g>
          <g><ellipse cx="89" cy="61" rx="11.5" ry="14.5" transform="rotate(28 89 61)" fill="#22232b" /></g>
          {happyFace ? (
            <g stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round">
              <path d="M46 61 Q52 54 58 61" />
              <path d="M82 61 Q88 54 94 61" />
            </g>
          ) : (
            <g className="eyes">
              <circle cx="52" cy="60" r="5.5" fill="#fff" />
              <circle cx="88" cy="60" r="5.5" fill="#fff" />
              <g className="pupils">
                <circle cx="52" cy="60" r="3" fill="#22232b" />
                <circle cx="88" cy="60" r="3" fill="#22232b" />
                <circle cx="53.2" cy="58.6" r="1" fill="#fff" />
                <circle cx="89.2" cy="58.6" r="1" fill="#fff" />
              </g>
            </g>
          )}
          <ellipse className="cheek" cx="40" cy="76" rx="7" ry="4.5" fill="#ff9fb8" />
          <ellipse className="cheek" cx="100" cy="76" rx="7" ry="4.5" fill="#ff9fb8" />
          <ellipse cx="70" cy="74" rx="6.5" ry="4.5" fill="#22232b" />
          {face === "thinking" && <circle cx="70" cy="85" r="3" fill="#22232b" />}
          {face === "sad" && <path d="M62 88 Q70 81 78 88" stroke="#22232b" strokeWidth="2.6" fill="none" strokeLinecap="round" />}
          {happyFace && !munching && (
            <g>
              <path d="M60 80 Q70 95 80 80 Z" fill="#22232b" />
              <path d="M64 86 Q70 92 76 86 Q70 84 64 86Z" fill="#ff8fab" />
            </g>
          )}
          {(face === "idle" || face === "listening") && (
            <path d="M63 80 Q66.5 84 70 80 Q73.5 84 77 80" stroke="#22232b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          )}
          {munching && (
            <g>
              <path className="mouth-open" d="M63 80 Q70 91 77 80 Z" fill="#22232b" />
              <path className="mouth-closed" d="M63 81.5 Q70 85 77 81.5" stroke="#22232b" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            </g>
          )}
          {face === "sad" && <path className="tear" d="M95 70 Q99 77 95 80 Q91 77 95 70Z" fill="#7cc7ff" />}
        </g>
        {munching && (
          <g className="snack-scene">
            <g className="snack">
              <path d="M24 80 C14 70 12 64 15 58 C22 63 25 70 24 80Z" fill="#8fd488" />
              <path d="M27 81 C22 92 16 95 11 95 C14 88 19 84 27 81Z" fill="#7cc576" />
              <rect x="22" y="79" width="34" height="7.5" rx="3.5" fill="#7cc576" />
              <rect x="36" y="79" width="2.5" height="7.5" fill="#5ea85a" />
              <rect className="bite bite-1" x="55" y="79" width="5" height="7.5" fill="#7cc576" />
              <rect className="bite bite-2" x="59" y="79" width="5" height="7.5" rx="2" fill="#7cc576" />
            </g>
            <g><ellipse cx="33" cy="95" rx="9" ry="14" transform="rotate(-35 33 95)" fill="#22232b" /></g>
            <circle className="crumb c1" cx="66" cy="90" r="1.6" fill="#7cc576" />
            <circle className="crumb c2" cx="71" cy="91" r="1.3" fill="#5ea85a" />
            <circle className="crumb c3" cx="75" cy="89" r="1.5" fill="#8fd488" />
          </g>
        )}
      </svg>
    </div>
  );
}
