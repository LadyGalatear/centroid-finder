export function drawHandMagic(pen, hands, width, height, opening, now) {
    const tips = hands.map((hand) =>
      [4, 8].map((index) => ({
        x: hand[index].x * width,
        y: hand[index].y * height,
      }))
    );
    const radius = Math.max(9, Math.min(width, height) * 0.027);
    const pulse = 0.9 + Math.sin(now / 140) * 0.1;
  
    pen.save();
    pen.globalCompositeOperation = "screen";
  
    for (const [index, [thumb, finger]] of tips.entries()) {
      const color = index === 0 ? "#c084fc" : "#ffc66d";
      const x = (thumb.x + finger.x) / 2;
      const y = (thumb.y + finger.y) / 2;
      const glow = pen.createRadialGradient(x, y, 0, x, y, radius * 2);
  
      glow.addColorStop(0, "#fff3da");
      glow.addColorStop(0.25, color);
      glow.addColorStop(1, "transparent");
  
      pen.fillStyle = glow;
      pen.fillRect(x - radius * 2, y - radius * 2, radius * 4, radius * 4);
      pen.strokeStyle = color;
      pen.shadowColor = color;
      pen.shadowBlur = radius * 0.65;
      pen.lineWidth = 2;
  
      const angle = now / 330;
      pen.beginPath();
      pen.arc(x, y, radius * (1 + opening) * pulse, angle, angle + Math.PI * 1.5);
      pen.stroke();
    }
  
    if (tips.length === 2) {
      for (let index = 0; index < 2; index += 1) {
        const start = tips[0][index];
        const end = tips[1][index];
        const gradient = pen.createLinearGradient(start.x, start.y, end.x, end.y);
  
        gradient.addColorStop(0, "#c084fc");
        gradient.addColorStop(0.5, "#fff2ce");
        gradient.addColorStop(1, "#ffc66d");
  
        pen.strokeStyle = gradient;
        pen.shadowColor = "#dab1ff";
        pen.lineWidth = 1.5 + opening * 2;
        pen.beginPath();
        pen.moveTo(start.x, start.y);
        pen.quadraticCurveTo(
          (start.x + end.x) / 2,
          (start.y + end.y) / 2 + Math.sin(now / 170 + index) * radius,
          end.x,
          end.y
        );
        pen.stroke();
      }
    }
  
    pen.restore();
  }