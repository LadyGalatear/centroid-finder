import { drawGrimoire } from "./grimoire-book.js";
import { drawHandMagic } from "./grimoire-effects.js";

import {
        FilesetResolver,
        HandLandmarker,
      } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs";

      console.log("MediaPipe loaded:", typeof HandLandmarker);

      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
      );

      const handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
        },
        runningMode: "VIDEO",
        numHands: 2,
      });

      console.log("Hand model ready");
      const input = document.querySelector("#videoInput");
      const video = document.querySelector("#video");
      let videoUrl;

      input.addEventListener("change", () => {
        const file = input.files[0];
        if (!file) return;

        if (videoUrl) URL.revokeObjectURL(videoUrl);

        videoUrl = URL.createObjectURL(file);
        video.src = videoUrl;
      });

      const overlay = document.querySelector("#handOverlay");
      const pen = overlay.getContext("2d");

      const palmTrail = [];
      let startNewSegment = true;

      function resetTrail() {
        palmTrail.length = 0;
        startNewSegment = true;
        pen.clearRect(0, 0, overlay.width, overlay.height);
      }

      input.addEventListener("change", resetTrail);
      video.addEventListener("seeking", resetTrail);

      function drawPalmTrail() {
        pen.beginPath();

        for (const point of palmTrail) {
          const px = point.x * overlay.width;
          const py = point.y * overlay.height;

          if (point.startsSegment) {
            pen.moveTo(px, py);
          } else {
            pen.lineTo(px, py);
          }
        }

        pen.strokeStyle = "#a855f7";
        pen.lineWidth = overlay.width * 0.007;
        pen.lineCap = "round";
        pen.lineJoin = "round";
        pen.stroke();
      }

      video.addEventListener("loadedmetadata", () => {
        overlay.width = video.videoWidth;
        overlay.height = video.videoHeight;
      });

      let lastDetectionTime = -Infinity;
      function drawHandFrame() {
        video.requestVideoFrameCallback(drawHandFrame);
        if (video.readyState < 2) return;

        const now = performance.now();
        if (now - lastDetectionTime < 33) return;
        lastDetectionTime = now;

        pen.clearRect(0, 0, overlay.width, overlay.height);

        if (video.srcObject) {
          const { landmarks } = handLandmarker.detectForVideo(video, now);
          const [firstHand, secondHand] = landmarks;
        
          const message = landmarks.length === 0
            ? "Raise one or both hands."
            : secondHand
              ? "Spread your hands apart to open the book."
              : "Spread your thumb and index finger to open the book.";
        
          if (trialResult.textContent !== message) {
            trialResult.textContent = message;
          }
        
          if (!firstHand) return;
        
          const firstPalm = firstHand[9];
          const secondPalm = secondHand ? secondHand[9] : firstPalm;
          const width = overlay.width;
          const height = overlay.height;
        
          const centerX = ((firstPalm.x + secondPalm.x) / 2) * width;
          const centerY = ((firstPalm.y + secondPalm.y) / 2) * height;
          const bookHeight = Math.min(width * 0.24, height * 0.34);
        
          const distance = (a, b) =>
            Math.hypot((a.x - b.x) * width, (a.y - b.y) * height);
        
          const palmSize = Math.max(1, distance(firstHand[0], firstPalm));
          const openingAmount = secondHand
            ? (distance(firstPalm, secondPalm) / width - 0.15) / 0.3
            : (distance(firstHand[4], firstHand[8]) / palmSize - 0.22) / 0.78;
          const opening = Math.max(0, Math.min(1, openingAmount));
        
          drawHandMagic(pen, landmarks, width, height, opening, now);
        
          const reveal = Math.max(0, Math.min(1, (opening - 0.12) / 0.3));
          if (reveal > 0) {
            pen.save();
            pen.globalAlpha = reveal;
            drawGrimoire(
              pen,
              centerX,
              centerY - (secondHand ? 0 : bookHeight * 0.6),
              bookHeight * (0.75 + reveal * 0.25),
              opening,
              now,
              Infinity
            );
            pen.restore();
          }
        
          return;
        }
        pen.beginPath();
        pen.ellipse(
          overlay.width * 0.5,
          overlay.height * 0.5,
          overlay.width * 0.06,
          overlay.height * 0.06,
          0,
          0,
          Math.PI * 2
        );
        pen.strokeStyle = "#fbbf24";
        pen.lineWidth = overlay.width * 0.006;
        pen.stroke();

        const result = handLandmarker.detectForVideo(video, now);
        const hand = result.landmarks[0];
        if (!hand) {
          startNewSegment = true;
          drawPalmTrail();
          return;
        }
        const palmPoints = [hand[0], hand[5], hand[9], hand[13], hand[17]];
        const x =
          palmPoints.reduce((sum, point) => sum + point.x, 0) /
          palmPoints.length;
        const y =
          palmPoints.reduce((sum, point) => sum + point.y, 0) /
          palmPoints.length;
        palmTrail.push({ x, y, startsSegment: startNewSegment });
        startNewSegment = false;
        drawPalmTrail();

        const fingers = [
          { joints: [1, 2, 3, 4], color: "#fbbf24" }, // Thumb
          { joints: [5, 6, 7, 8], color: "#22d3ee" }, // Index
          { joints: [9, 10, 11, 12], color: "#f472b6" }, // Middle
          { joints: [13, 14, 15, 16], color: "#4ade80" }, // Ring
          { joints: [17, 18, 19, 20], color: "#a855f7" }, // Pinky
        ];

        pen.lineWidth = overlay.width * 0.005;
        pen.lineCap = "round";
        pen.lineJoin = "round";

        pen.strokeStyle = "#d8b4fe";
        pen.beginPath();
        pen.moveTo(hand[0].x * overlay.width, hand[0].y * overlay.height);

        for (const joint of [1, 5, 9, 13, 17, 0]) {
          pen.lineTo(
            hand[joint].x * overlay.width,
            hand[joint].y * overlay.height
          );
        }

        pen.stroke();

        for (const finger of fingers) {
          const [base, ...joints] = finger.joints;

          pen.beginPath();
          pen.moveTo(
            hand[base].x * overlay.width,
            hand[base].y * overlay.height
          );

          for (const joint of joints) {
            pen.lineTo(
              hand[joint].x * overlay.width,
              hand[joint].y * overlay.height
            );
          }

          pen.strokeStyle = finger.color;
          pen.stroke();

          pen.save();
          pen.shadowColor = finger.color;
          pen.shadowBlur = overlay.width * 0.012;
          pen.fillStyle = "#fff";

          for (const joint of finger.joints) {
            pen.beginPath();
            pen.arc(
              hand[joint].x * overlay.width,
              hand[joint].y * overlay.height,
              overlay.width * 0.005,
              0,
              Math.PI * 2
            );
            pen.fill();
          }

          pen.restore();
        }
        
        const sealRadius = overlay.width * 0.045;

pen.save();
pen.translate(x * overlay.width, y * overlay.height);
pen.rotate(now / 650);
pen.lineWidth = Math.max(2, sealRadius * 0.06);
pen.shadowBlur = sealRadius * 0.3;

pen.strokeStyle = "#fbbf24";
pen.shadowColor = "#fbbf24";
pen.setLineDash([sealRadius * 0.28, sealRadius * 0.14]);
pen.beginPath();
pen.arc(0, 0, sealRadius, 0, Math.PI * 2);
pen.stroke();

pen.setLineDash([]);
pen.strokeStyle = "#c084fc";
pen.shadowColor = "#c084fc";
pen.rotate(Math.PI / 4);
pen.strokeRect(-sealRadius / 2, -sealRadius / 2, sealRadius, sealRadius);

pen.restore(); 
      }
      video.requestVideoFrameCallback(drawHandFrame);


      const trialResult = document.querySelector("#trialResult");

input.addEventListener("change", () => {
  trialResult.textContent = "";
});

video.addEventListener("seeking", () => {
  trialResult.textContent = "";
});

video.addEventListener("ended", async () => {
  const finishedVideo = video.src;
  trialResult.textContent = "Checking your attempt...";

  try {
    const response = await fetch("/grimoire/check-target", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: palmTrail }),
    });

    if (!response.ok) throw new Error("Target check failed");

    const { hit } = await response.json();
    if (video.src !== finishedVideo || !video.ended) return;

    trialResult.textContent = hit ? "Target reached!" : "Try again!";
  } catch {
    if (video.src !== finishedVideo || !video.ended) return;
    trialResult.textContent = "Could not check your attempt.";
  }
});

const cameraButton = document.querySelector("#cameraButton");

function stopCamera() {
  if (!video.srcObject) return;

  for (const track of video.srcObject.getTracks()) {
    track.stop();
  }

  video.srcObject = null;
  cameraButton.textContent = "Start camera";
  resetTrail();
}

input.addEventListener("change", stopCamera, { capture: true });

cameraButton.addEventListener("click", async () => {
  if (video.srcObject) {
    stopCamera();
    return;
  }

  cameraButton.disabled = true;

  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false,
    });
    video.muted = true;
    resetTrail();
    await video.play();
    cameraButton.textContent = "Stop camera";
    trialResult.textContent = "";
  } catch (error) {
    stopCamera();
    trialResult.textContent = `Camera could not start (${error.name}).`;
  } finally {
    cameraButton.disabled = false;
  }
});
