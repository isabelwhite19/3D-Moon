// ==========================================
// 3D MOON
// ==========================================

let moonTexture;
let earthTexture;
let stars = [];
let earthSpin = 0.0;

// Camera spherical coordinates around the stationary moon at (0, 0, 0)
let camYaw = 0.0;       // Horizontal angle around the moon
let camPitch = -0.18;   // Vertical elevation angle in the sky
let camRadius = 520;    // Distance from the center of the moon
let autoDrift = true;

// Web Audio API ambient space synth state
let audioCtx = null;
let masterGain = null;
let musicStarted = false;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke();

  // Create offscreen p5.Graphics canvases for the moon and background Earth
  moonTexture = createGraphics(1024, 512);
  generateArtisticMoonTexture(moonTexture);

  earthTexture = createGraphics(1024, 512);
  generateArtisticEarthTexture(earthTexture);

  // Generate surrounding 3D starfield in the sky
  for (let i = 0; i < 360; i++) {
    stars.push({
      x: random(-1400, 1400),
      y: random(-1400, 1400),
      z: random(-1400, 1400),
      size: random(1.4, 4.0),
      alpha: random(110, 255)
    });
  }

  initSpaceMusic();
}

function initSpaceMusic() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  if (!audioCtx) {
    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.16, audioCtx.currentTime + 2.0);
    masterGain.connect(audioCtx.destination);

    // Warm low-pass filter for a deep, airy space pad
    const lowpass = audioCtx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(420, audioCtx.currentTime);
    lowpass.Q.setValueAtTime(1.4, audioCtx.currentTime);
    lowpass.connect(masterGain);

    // Slow LFO gently sweeping the filter cutoff
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.setValueAtTime(0.06, audioCtx.currentTime);
    lfoGain.gain.setValueAtTime(140, audioCtx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);
    lfo.start();

    // Soft space chord frequencies (D2, A2, E3, F#3, A3)
    const freqs = [73.42, 110.0, 164.81, 185.0, 220.0];

    freqs.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const voiceGain = audioCtx.createGain();

      osc.type = idx % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.detune.setValueAtTime((idx - 2) * 5, audioCtx.currentTime);

      voiceGain.gain.setValueAtTime(0.18 / freqs.length, audioCtx.currentTime);

      osc.connect(voiceGain);
      osc.connect(lowpass);
      osc.start();
    });

    musicStarted = true;
  }

  if (musicStarted && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
}

function generateArtisticMoonTexture(pg) {
  pg.background(216, 212, 202);
  pg.noStroke();

  // Soft maria (dark lunar plains) patches
  for (let i = 0; i < 45; i++) {
    let x = random(pg.width);
    let y = random(pg.height);
    let w = random(60, 220);
    let h = random(40, 140);
    pg.fill(158, 155, 148, random(18, 38));
    pg.ellipse(x, y, w, h);
  }

  // Fine surface grain & tonal variation
  for (let i = 0; i < 3200; i++) {
    let x = random(pg.width);
    let y = random(pg.height);
    let shade = random(-24, 22);
    pg.fill(205 + shade, 201 + shade, 192 + shade, 45);
    pg.circle(x, y, random(1.5, 5));
  }

  // Layered craters with sunlit rims and shadowed basins
  for (let i = 0; i < 110; i++) {
    let cx = random(pg.width);
    let cy = random(pg.height);
    let r = random(8, 48);

    // Shadowed inner floor
    pg.fill(132, 129, 124, 95);
    pg.circle(cx + r * 0.12, cy + r * 0.1, r * 1.85);

    // Brighter rim highlight on the light-facing side
    pg.noFill();
    pg.stroke(242, 239, 232, 120);
    pg.strokeWeight(max(1, r * 0.08));
    pg.arc(cx, cy, r * 1.95, r * 1.95, PI * 0.85, PI * 1.85);
    pg.noStroke();
  }
}

function generateArtisticEarthTexture(pg) {
  pg.background(24, 78, 148);
  pg.noStroke();

  // Deeper ocean basins
  for (let i = 0; i < 30; i++) {
    pg.fill(14, 48, 102, random(25, 55));
    pg.ellipse(random(pg.width), random(pg.height), random(120, 320), random(70, 180));
  }

  // Stylized landmasses / continents
  for (let i = 0; i < 28; i++) {
    let cx = random(pg.width);
    let cy = random(pg.height * 0.18, pg.height * 0.82);
    let w = random(70, 210);
    let h = random(45, 130);

    pg.fill(72, 142, 92, random(135, 195));
    pg.ellipse(cx, cy, w, h);

    // Warm/sandy coast & highland accents
    pg.fill(148, 156, 94, random(45, 95));
    pg.ellipse(cx + w * 0.12, cy - h * 0.08, w * 0.55, h * 0.5);
  }

  // Polar ice caps
  pg.fill(238, 245, 252, 210);
  pg.rect(0, 0, pg.width, pg.height * 0.08);
  pg.rect(0, pg.height * 0.92, pg.width, pg.height * 0.08);

  // Soft cloud bands
  for (let i = 0; i < 42; i++) {
    pg.fill(250, 253, 255, random(28, 68));
    pg.ellipse(random(pg.width), random(pg.height), random(90, 260), random(14, 38));
  }
}

function draw() {
  background(8, 11, 20);

  if (audioCtx && audioCtx.state === "suspended" && frameCount % 60 === 0) {
    audioCtx.resume().catch(() => {});
  }

  // Optional gentle sky orbit when not dragging
  if (autoDrift && !mouseIsPressed) {
    camYaw += 0.0026;
  }

  earthSpin += 0.002;

  // Allow W/S or Up/Down arrows to move closer or further in the sky
  if (keyIsDown(87) || keyIsDown(UP_ARROW)) {
    camRadius = max(210, camRadius - 6);
  }
  if (keyIsDown(83) || keyIsDown(DOWN_ARROW)) {
    camRadius = min(1100, camRadius + 6);
  }

  // Convert spherical sky angles into 3D camera coordinates around (0, 0, 0)
  let cosPitch = cos(camPitch);
  let camX = camRadius * cosPitch * sin(camYaw);
  let camY = camRadius * sin(camPitch);
  let camZ = camRadius * cosPitch * cos(camYaw);

  camera(camX, camY, camZ, 0, 0, 0, 0, 1, 0);

  // Lighting: directional sunlight + soft ambient fill
  ambientLight(55, 60, 78);
  directionalLight(255, 248, 230, -0.75, 0.25, -0.65);
  pointLight(120, 165, 255, 340, -220, 320);

  // Draw surrounding 3D starfield
  for (let s of stars) {
    push();
    translate(s.x, s.y, s.z);
    fill(245, 248, 255, s.alpha);
    sphere(s.size);
    pop();
  }

  // Little Earth in the background
  push();
  translate(-780, -260, -860);
  rotateZ(0.22);
  rotateY(earthSpin);
  specularMaterial(180);
  shininess(10);
  texture(earthTexture);
  sphere(48, 48, 36);
  pop();

  // Stationary 3D Moon at the origin
  push();
  specularMaterial(230);
  shininess(12);
  texture(moonTexture);
  sphere(145, 64, 48);
  pop();
}

function mouseDragged() {
  let sensitivity = 0.007;
  camYaw -= (mouseX - pmouseX) * sensitivity;
  camPitch += (mouseY - pmouseY) * sensitivity;
  camPitch = constrain(camPitch, -HALF_PI * 0.85, HALF_PI * 0.85);
}

function mouseWheel(event) {
  camRadius = constrain(camRadius + event.delta * 0.4, 210, 1100);
  return false;
}

function keyPressed() {
  if (key === ' ') {
    autoDrift = !autoDrift;
  } else if (key === 'r' || key === 'R') {
    camYaw = 0.0;
    camPitch = -0.18;
    camRadius = 520;
    autoDrift = true;
  } else if (key === 'n' || key === 'N') {
    generateArtisticMoonTexture(moonTexture);
    generateArtisticEarthTexture(earthTexture);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}