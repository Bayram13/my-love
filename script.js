// Global State
let audioCtx = null;
let musicInterval = null;
let musicPlaying = false;
let delayNode = null;
let feedbackGain = null;
let filterNode = null;

// Confetti Canvas System
const confettiSettings = {
  colors: ['#b76e79', '#d4a5b8', '#f3e5ab', '#ffffff', '#e290ac', '#d4af37'],
  count: 150,
  spread: 80,
};

// --- Web Audio Music Box Synthesizer ---
function initAudio() {
  if (audioCtx) return;
  
  // Create Audio Context (supporting webkit fallback)
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContext();

  // Create nodes
  filterNode = audioCtx.createBiquadFilter();
  filterNode.type = 'lowpass';
  filterNode.frequency.setValueAtTime(1200, audioCtx.currentTime); // Warm music box tone

  delayNode = audioCtx.createDelay(1.0);
  delayNode.delayTime.setValueAtTime(0.35, audioCtx.currentTime); // Echo delay

  feedbackGain = audioCtx.createGain();
  feedbackGain.gain.setValueAtTime(0.4, audioCtx.currentTime); // Echo feedback amount

  // Hook up delay feedback loop
  delayNode.connect(feedbackGain);
  feedbackGain.connect(delayNode);

  // Connect components
  // Synth -> Filter -> Destination
  // Synth -> Filter -> Delay -> Destination
  filterNode.connect(audioCtx.destination);
  filterNode.connect(delayNode);
  delayNode.connect(audioCtx.destination);
}

// Convert MIDI note to Frequency
function mtof(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// Play a single music box note
function playPluck(note, time, velocity = 0.5) {
  if (!audioCtx || audioCtx.state === 'suspended') return;

  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  // Use a triangle wave for the metal comb music box sound
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(mtof(note), time);

  // Pluck Envelope: Instant attack, long decay
  gainNode.gain.setValueAtTime(0, time);
  gainNode.gain.linearRampToValueAtTime(0.15 * velocity, time + 0.005);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 2.0);

  osc.connect(gainNode);
  gainNode.connect(filterNode);

  osc.start(time);
  osc.stop(time + 2.1);
}

// Play a magical chime sound (for candle blow or gift open)
function playMagicChime() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const notes = [72, 76, 79, 84, 88, 91, 96]; // C major pentatonic sweep
  notes.forEach((note, index) => {
    playPluck(note, now + index * 0.08, 0.6);
  });
}

// Music Box Sequencer Loop
// A sweet romantic chord progression: Cmaj9 - G6 - Am9 - Fmaj7
const chords = [
  // C Major 9: C, E, G, B, D
  { bass: 36, arpeggio: [48, 52, 55, 59, 62], melody: [72, 74, 76, 79, 83] },
  // G Major 6: G, B, D, E, G
  { bass: 43, arpeggio: [50, 55, 59, 62, 67], melody: [71, 74, 76, 79, 83] },
  // A Minor 9: A, C, E, G, B
  { bass: 33, arpeggio: [45, 48, 52, 55, 59], melody: [72, 76, 79, 81, 83] },
  // F Major 7: F, A, C, E, G
  { bass: 41, arpeggio: [48, 52, 55, 57, 60], melody: [72, 76, 77, 79, 84] }
];

let step = 0;
function startMusic() {
  initAudio();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  musicPlaying = true;
  document.querySelector('.audio-control-widget').classList.add('playing');
  document.querySelector('.audio-status-text').textContent = 'Açıq';

  let nextNoteTime = audioCtx.currentTime;
  const tempo = 140; // BPM
  const stepDuration = 60 / tempo / 2; // 8th notes

  musicInterval = setInterval(() => {
    const now = audioCtx.currentTime;
    // Schedule notes slightly ahead for glitch-free playback
    while (nextNoteTime < now + 0.1) {
      scheduleStep(step, nextNoteTime);
      nextNoteTime += stepDuration;
      step = (step + 1) % 32;
    }
  }, 50);
}

function stopMusic() {
  musicPlaying = false;
  if (musicInterval) {
    clearInterval(musicInterval);
  }
  document.querySelector('.audio-control-widget').classList.remove('playing');
  document.querySelector('.audio-status-text').textContent = 'Sakit';
}

function toggleMusic() {
  if (musicPlaying) {
    stopMusic();
  } else {
    startMusic();
  }
}

// Sequencer Grid: 32 Steps
function scheduleStep(currentStep, time) {
  const bar = Math.floor(currentStep / 8);
  const barStep = currentStep % 8;
  const chord = chords[bar];

  // 1. Play Bass on step 0
  if (barStep === 0) {
    playPluck(chord.bass, time, 0.7);
  }

  // 2. Play Arpeggios on steady rhythm
  if (barStep === 2) {
    playPluck(chord.arpeggio[0], time, 0.4);
  }
  if (barStep === 4) {
    playPluck(chord.arpeggio[1], time, 0.4);
  }
  if (barStep === 6) {
    playPluck(chord.arpeggio[2], time, 0.4);
  }

  // 3. Play sweet melody notes
  // Custom sweet melody sequence over the chord loop
  const melodyPattern = [
    // Bar 0 (Cmaj9)
    [64, -1, 76, -1, 79, -1, 83, 79],
    // Bar 1 (G6)
    [67, -1, 74, -1, 79, -1, 83, 74],
    // Bar 2 (Am9)
    [69, -1, 76, -1, 79, -1, 81, 76],
    // Bar 3 (Fmaj7)
    [72, -1, 76, 79, 84, -1, 79, 72]
  ];

  const noteToPlay = melodyPattern[bar][barStep];
  if (noteToPlay !== -1) {
    // Add slightly higher velocity for melody line to make it sing
    playPluck(noteToPlay, time, 0.6);
  }
}


// --- Particle Canvas Engine (Hearts & Stars) ---
const particleCanvas = document.getElementById('particle-canvas');
const pCtx = particleCanvas.getContext('2d');
let particles = [];
let animationFrameId = null;

function resizeCanvas() {
  particleCanvas.width = window.innerWidth;
  particleCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);

class Particle {
  constructor() {
    this.reset();
    this.y = Math.random() * particleCanvas.height; // Spread initially
  }

  reset() {
    this.x = Math.random() * particleCanvas.width;
    this.y = particleCanvas.height + 20;
    this.size = Math.random() * 8 + 4;
    this.speedY = Math.random() * 0.8 + 0.3;
    this.speedX = Math.random() * 0.4 - 0.2;
    this.opacity = Math.random() * 0.5 + 0.15;
    this.isHeart = Math.random() > 0.4; // 60% hearts, 40% stars
    this.pulseSpeed = Math.random() * 0.02 + 0.01;
    this.pulsePhase = Math.random() * Math.PI;
    this.color = ['#ff85a1', '#ffb3c1', '#ffc6ff', '#e290ac', '#d84a75'][Math.floor(Math.random() * 5)];
  }

  update() {
    this.y -= this.speedY;
    this.x += this.speedX;
    this.pulsePhase += this.pulseSpeed;

    // Fade out near top
    if (this.y < 50) {
      this.opacity -= 0.01;
    }

    if (this.y < -10 || this.opacity <= 0 || this.x < -10 || this.x > particleCanvas.width + 10) {
      this.reset();
    }
  }

  draw() {
    pCtx.save();
    pCtx.globalAlpha = this.opacity * (0.8 + 0.2 * Math.sin(this.pulsePhase));
    
    if (this.isHeart) {
      // Draw Heart shape
      pCtx.fillStyle = this.color;
      pCtx.beginPath();
      const topCurveHeight = this.size * 0.3;
      pCtx.moveTo(this.x, this.y + topCurveHeight);
      
      // Top left curve
      pCtx.bezierCurveTo(
        this.x - this.size / 2, this.y - topCurveHeight,
        this.x - this.size, this.y + topCurveHeight,
        this.x, this.y + this.size
      );
      
      // Top right curve
      pCtx.bezierCurveTo(
        this.x + this.size, this.y + topCurveHeight,
        this.x + this.size / 2, this.y - topCurveHeight,
        this.x, this.y + topCurveHeight
      );
      
      pCtx.closePath();
      pCtx.fill();
    } else {
      // Draw glowing Sparkle/Star
      pCtx.fillStyle = '#ebd57b';
      pCtx.shadowBlur = 8;
      pCtx.shadowColor = '#ebd57b';
      pCtx.beginPath();
      pCtx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
      pCtx.fill();
    }
    pCtx.restore();
  }
}

function initParticles() {
  resizeCanvas();
  particles = [];
  const particleCount = Math.min(60, Math.floor(window.innerWidth / 20));
  for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle());
  }
}

function animateParticles() {
  pCtx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
  particles.forEach(p => {
    p.update();
    p.draw();
  });
  animationFrameId = requestAnimationFrame(animateParticles);
}


// --- Confetti celebration canvas system ---
let confettiList = [];
let confettiFrameId = null;
const confCanvas = document.createElement('canvas');
confCanvas.style.position = 'fixed';
confCanvas.style.top = '0';
confCanvas.style.left = '0';
confCanvas.style.width = '100vw';
confCanvas.style.height = '100vh';
confCanvas.style.zIndex = '9998';
confCanvas.style.pointerEvents = 'none';
document.body.appendChild(confCanvas);

const cCtx = confCanvas.getContext('2d');

function resizeConfettiCanvas() {
  confCanvas.width = window.innerWidth;
  confCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeConfettiCanvas);

class Confetti {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 8 + 6;
    this.color = confettiSettings.colors[Math.floor(Math.random() * confettiSettings.colors.length)];
    
    // Spread physics
    const angle = Math.random() * Math.PI * 2;
    const velocity = Math.random() * 12 + 4;
    this.speedX = Math.cos(angle) * velocity;
    this.speedY = Math.sin(angle) * velocity - 3; // Initial upward force
    
    this.gravity = 0.25;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 10 - 5;
    this.opacity = 1;
    this.life = 120 + Math.random() * 60; // Lifetime frames
  }

  update() {
    this.speedY += this.gravity;
    this.x += this.speedX;
    this.y += this.speedY;
    this.rotation += this.rotationSpeed;
    this.life--;
    
    if (this.life < 40) {
      this.opacity -= 0.025;
    }
  }

  draw() {
    cCtx.save();
    cCtx.translate(this.x, this.y);
    cCtx.rotate((this.rotation * Math.PI) / 180);
    cCtx.globalAlpha = Math.max(0, this.opacity);
    cCtx.fillStyle = this.color;
    // Draw rectangles for confetti flakes
    cCtx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size / 2);
    cCtx.restore();
  }
}

function triggerCelebration(originX, originY) {
  resizeConfettiCanvas();
  for (let i = 0; i < confettiSettings.count; i++) {
    confettiList.push(new Confetti(originX, originY));
  }
  
  if (!confettiFrameId) {
    animateConfetti();
  }
}

function animateConfetti() {
  cCtx.clearRect(0, 0, confCanvas.width, confCanvas.height);
  confettiList = confettiList.filter(c => c.life > 0 && c.opacity > 0);
  
  confettiList.forEach(c => {
    c.update();
    c.draw();
  });

  if (confettiList.length > 0) {
    confettiFrameId = requestAnimationFrame(animateConfetti);
  } else {
    cCtx.clearRect(0, 0, confCanvas.width, confCanvas.height);
    confettiFrameId = null;
  }
}


// --- DOM Interactive Components Logic ---

// Intro dismiss click handler
document.querySelector('.intro-heart-container').addEventListener('click', () => {
  const intro = document.getElementById('intro-screen');
  const main = document.querySelector('main');
  
  intro.classList.add('fade-out');
  main.classList.add('fade-in');
  
  // Initialize and start background animations
  initParticles();
  animateParticles();
  
  // Start Music
  startMusic();
  
  // Trigger initial gentle celebration of hearts
  triggerCelebration(window.innerWidth / 2, window.innerHeight / 2);
});

// Candle blowing handler
const candles = document.querySelectorAll('.candle');
const wishesCard = document.querySelector('.wishes-card');
let blownCount = 0;

candles.forEach(candle => {
  candle.addEventListener('click', function() {
    if (this.classList.contains('blown')) return;
    
    this.classList.add('blown');
    blownCount++;
    
    // Confetti splash around the specific candle
    const rect = this.getBoundingClientRect();
    triggerCelebration(rect.left + rect.width / 2, rect.top);
    
    // Play sweet chime
    if (audioCtx) {
      playPluck(84 + blownCount * 4, audioCtx.currentTime, 0.6);
    }
    
    // If all three candles are blown
    if (blownCount === candles.length) {
      setTimeout(() => {
        // Grand celebration explosion
        playMagicChime();
        triggerCelebration(window.innerWidth / 2, window.innerHeight * 0.4);
        
        // Reveal birthday wish letter
        wishesCard.style.display = 'block';
        wishesCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 800);
    }
  });
});

// Flip Cards toggle handler
const flipCards = document.querySelectorAll('.flip-card');
flipCards.forEach(card => {
  card.addEventListener('click', function() {
    this.classList.toggle('flipped');
    if (audioCtx) {
      // Gentle music box note when flipping cards
      playPluck(76, audioCtx.currentTime, 0.4);
    }
  });
});

// 3D Gift Box opening handler
const giftBox = document.querySelector('.gift-box-3d');
const giftCard = document.querySelector('.gift-card');

giftBox.addEventListener('click', function() {
  if (this.classList.contains('opened')) return;
  
  this.classList.add('opened');
  
  // Trigger magical sound effect
  if (audioCtx) {
    playMagicChime();
  }
  
  // Trigger rich confetti burst from the gift box position
  const rect = this.getBoundingClientRect();
  triggerCelebration(rect.left + rect.width / 2, rect.top + rect.height / 2);
  
  // Slide up gift card message
  setTimeout(() => {
    giftCard.classList.add('revealed');
    giftCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 600);
});

// Audio button toggle handler
document.querySelector('.audio-btn').addEventListener('click', toggleMusic);
