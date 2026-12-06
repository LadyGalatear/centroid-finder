const canvas = document.createElement("canvas");
const rank = document.createElement("div");

canvas.setAttribute("aria-hidden", "true");
Object.assign(canvas.style, {
  position: "fixed",
  inset: "0",
  width: "100%",
  height: "100%",
  pointerEvents: "none",
  zIndex: "100",
});

rank.setAttribute("role", "status");
Object.assign(rank.style, {
  position: "fixed",
  top: "clamp(1rem, 6vh, 4rem)",
  left: "50%",
  transform: "translateX(-50%)",
  width: "max-content",
  maxWidth: "calc(100% - 2rem)",
  padding: "0.65rem 1.4rem",
  border: "1px solid currentColor",
  borderRadius: "1rem",
  background: "rgba(19, 10, 34, 0.92)",
  textAlign: "center",
  pointerEvents: "none",
  zIndex: "101",
});

canvas.hidden = true;
rank.hidden = true;
document.body.append(canvas, rank);

const pen = canvas.getContext("2d");
const shown = new WeakMap();

let frame = 0;
let rankTimer = 0;

export function showScreenSpell(book, cameraCanvas) {
  const castAt = book.castAt;
  if (!Number.isFinite(castAt) || shown.get(book) === castAt) return;

  const page = book.page ?? 0;
  shown.set(book, castAt);
  cancelAnimationFrame(frame);
  clearTimeout(rankTimer);

  const { spell } = book;
  const camera = cameraCanvas.getBoundingClientRect();
  const x = camera.left + (book.x / cameraCanvas.width) * camera.width;
  const y = camera.top + (book.y / cameraCanvas.height) * camera.height;
  const color = spell.color ?? "#e2bbff";

  const title = document.createElement("div");
  title.textContent = spell.title;
  title.style.font = "600 clamp(1rem, 3vw, 1.6rem) Georgia, serif";

  const grade = document.createElement("div");
  grade.textContent = `RANK ${spell.rank}`;
  grade.style.font = "bold clamp(2rem, 7vw, 4.75rem) Georgia, serif";
  grade.style.textShadow = `0 0 24px ${color}`;

  rank.replaceChildren(title, grade);
  rank.style.color = color;
  rank.hidden = false;

  rankTimer = window.setTimeout(() => {
    rank.hidden = true;
  }, 2300);

  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;
  canvas.width = screenWidth;
  canvas.height = screenHeight;
  canvas.hidden = false;

  const reach = Math.hypot(
    Math.max(x, screenWidth - x),
    Math.max(y, screenHeight - y)
  );
  const start = performance.now();

  function draw(now) {
    const progress = Math.min(1, (now - start) / 1100);
    const expansion = 1 - (1 - progress) ** 2;
    const radius = 20 + reach * expansion;
    const fade = 1 - progress;

    pen.clearRect(0, 0, screenWidth, screenHeight);
    if (progress >= 1) {
      canvas.hidden = true;
      return;
    }

    pen.save();
    pen.translate(x, y);

    // A soft halo expands from the palm across the browser window.
    pen.save();

    const glowRadius = 22 + reach * expansion;
    const glow = pen.createRadialGradient(0, 0, 0, 0, 0, glowRadius);
    glow.addColorStop(0, "#fff5ff");
    glow.addColorStop(0.1, color);
    glow.addColorStop(0.42, "#8c43ff");
    glow.addColorStop(1, "transparent");

    pen.globalAlpha = fade * 0.34;
    pen.fillStyle = glow;
    pen.beginPath();
    pen.arc(0, 0, glowRadius, 0, Math.PI * 2);
    pen.fill();

    pen.globalAlpha = fade * 0.8;
    pen.strokeStyle = "#f7e5ff";
    pen.lineWidth = 2 + fade * 5;
    pen.shadowColor = "#b274ff";
    pen.shadowBlur = 20;
    pen.beginPath();
    pen.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
    pen.stroke();

    pen.restore();
    pen.strokeStyle = color;
    pen.fillStyle = color;
    pen.shadowColor = color;
    pen.shadowBlur = 16;
    pen.globalAlpha = fade * 0.8;
    pen.lineWidth = 2 + fade * 3;

    if (page === 0) {
      for (let i = 0; i < 30; i++) {
        const angle = i * 2.399;
        const distance = radius * (0.28 + (i % 7) * 0.12);
        pen.beginPath();
        pen.moveTo(
          Math.cos(angle) * distance * 0.76,
          Math.sin(angle) * distance * 0.76
        );
        pen.lineTo(Math.cos(angle) * distance, Math.sin(angle) * distance);
        pen.stroke();
      }
    } else if (page === 1) {
      for (const scale of [0.5, 0.75, 1]) {
        pen.beginPath();
        pen.arc(0, 0, radius * scale, 0, Math.PI * 2);
        pen.stroke();
      }
    } else {
      const sealSize = Math.min(screenWidth, screenHeight) * 0.16;
      const sealRadius = sealSize * (0.35 + expansion * 0.65);

      // The flash starts at the palm.
      pen.fillStyle = "#f8f1ff";
      pen.shadowColor = "#b78cff";
      pen.shadowBlur = 24;
      pen.globalAlpha = fade * 0.85;
      pen.beginPath();
      pen.arc(0, 0, 4 + fade * 13, 0, Math.PI * 2);
      pen.fill();

      // A silver ring expands across the screen.
      pen.strokeStyle = "#e3d3ff";
      pen.globalAlpha = fade * 0.72;
      pen.lineWidth = 2 + fade * 4;
      pen.beginPath();
      pen.arc(0, 0, radius, 0, Math.PI * 2);
      pen.stroke();

      // A rotating seal surrounds the crescent.
      pen.save();
      pen.rotate(progress * 0.8);
      pen.strokeStyle = "#bb8dff";
      pen.lineWidth = 2;
      pen.beginPath();
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        const length = sealRadius * (i % 2 === 0 ? 1 : 0.78);
        const px = Math.cos(angle) * length;
        const py = Math.sin(angle) * length;

        if (i === 0) pen.moveTo(px, py);
        else pen.lineTo(px, py);
      }
      pen.closePath();
      pen.stroke();
      pen.restore();

      const moon = sealRadius * 0.47;
      pen.fillStyle = "#f8f1ff";
      pen.beginPath();
      pen.arc(0, 0, moon, 0.7, Math.PI * 2 - 0.7);
      pen.quadraticCurveTo(-moon * 0.7, 0, moon * 0.76, moon * 0.64);
      pen.closePath();
      pen.fill();
    }

    pen.restore();
    frame = requestAnimationFrame(draw);
  }

  frame = requestAnimationFrame(draw);
}
