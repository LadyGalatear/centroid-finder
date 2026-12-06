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
  const page = book.page ?? 0;
  const castAt = book.flippedAt ?? book.openedAt;
  const previous = shown.get(book);

  if (previous?.page === page && previous.castAt === castAt) return;
  shown.set(book, { page, castAt });

  cancelAnimationFrame(frame);
  clearTimeout(rankTimer);

  const { spell } = book;
  const camera = cameraCanvas.getBoundingClientRect();
  const x = camera.left + book.x / cameraCanvas.width * camera.width;
  const y = camera.top + book.y / cameraCanvas.height * camera.height;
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
      pen.rotate(progress * 1.2);
      pen.beginPath();

      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        const distance = radius * (i % 2 === 0 ? 0.85 : 0.38);
        pen.lineTo(Math.cos(angle) * distance, Math.sin(angle) * distance);
      }

      pen.closePath();
      pen.stroke();
    }

    pen.restore();
    frame = requestAnimationFrame(draw);
  }

  frame = requestAnimationFrame(draw);
}