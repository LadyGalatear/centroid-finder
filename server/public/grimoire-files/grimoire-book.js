export function drawGrimoire(pen, x, y, height, opening) {
  const width = height * 0.68;

  pen.save();
  pen.translate(x, y);
  pen.scale(height, height);

  function panel(left, top, w, h, light, dark, border) {
    const gradient = pen.createLinearGradient(left, top, left + w, top + h);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, dark);
    pen.fillStyle = gradient;
    pen.strokeStyle = border;
    pen.lineWidth = 0.014;
    pen.beginPath();
    pen.roundRect(left, top, w, h, 0.035);
    pen.fill();
    pen.stroke();
  }

  const pageWidth = width / height;
  const hinge = (1 - opening) * -pageWidth / 2;
  pen.translate(hinge, 0);
  pen.shadowColor = "#bb77f6";
  pen.shadowBlur = height * 0.14;
  panel(0, -0.5, pageWidth, 1, "#603967", "#1d102e", "#ba884a");
  pen.shadowBlur = 0;
  panel(0.035, -0.452, pageWidth - 0.078, 0.91, "#fff1be", "#c59a60", "#9c733e");
  pen.fillStyle = "#6f4c35";
  pen.textAlign = "center";
  pen.font = "0.071px Georgia";
  pen.fillText("MOON SPELL", pageWidth / 2, -0.24);
  pen.fillStyle = "#a98355";
  for (let row = 0; row < 5; row += 1) {
    pen.fillRect(0.14, -0.12 + row * 0.077, 0.38 - (row % 2) * 0.07, 0.009);
  }

  const coverAngle = opening * Math.PI;
  const projectedWidth = Math.cos(coverAngle);
  if (Math.abs(projectedWidth) > 0.02) {
    pen.save();
    pen.scale(projectedWidth, 1);
    const front = projectedWidth > 0;
    panel(0, -0.5, pageWidth, 1,
      front ? "#633773" : "#eec68a",
      front ? "#20102c" : "#a97542",
      "#c99a55");
    pen.strokeStyle = "#e3b970";
    pen.lineWidth = 0.009;
    pen.strokeRect(0.055, -0.425, pageWidth - 0.11, 0.85);
    if (front) {
      pen.beginPath();
      pen.arc(pageWidth / 2, -0.02, 0.16, 0, Math.PI * 2);
      pen.stroke();
      pen.beginPath();
      pen.arc(pageWidth / 2, -0.02, 0.095, 0.5, Math.PI * 1.65);
      pen.stroke();
      pen.fillStyle = "#ffe1a2";
      pen.fillText("GRIMOIRE", pageWidth / 2, 0.28);
    }
    pen.restore();
  }
  pen.restore();
}
