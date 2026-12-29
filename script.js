
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const menu = document.getElementById("menu");
const status = document.getElementById("status");

const photo = new Image();

let W, H, DPR;

let particles = [];
let binary = [];
let glitterParticles = [];

let photoReady = false;
let playing = false;
let startTime = 0;


// =====================================
// ANIMATION SETTINGS
// =====================================

const PARTICLE_COUNT = 45000;

const BINARY_COUNT = 450;

const GLITTER_COUNT = 200;

const SAMPLE_SIZE = 900;

const MAX_ZOOM = 1.15;

const BRIGHTNESS = 1.35;

const PIXEL_FILL = 0.82;


// APPROXIMATE FACIAL POSITIONS

const EYE_Y = 0.43;

const LEFT_EYE_X = 0.35;

const RIGHT_EYE_X = 0.65;

const HAIR_LINE = 0.23;

let sampleStep = 3;


// =====================================
// HELPER FUNCTIONS
// =====================================

function random(min, max) {

    return Math.random() * (max - min) + min;
}

function smooth(value) {

    value = Math.max(0, Math.min(1, value));

    return value * value * (3 - 2 * value);
}

function lerp(a, b, t) {

    return a + (b - a) * t;
}


// =====================================
// HIGH RESOLUTION CANVAS
// =====================================

function resize() {

    W = window.innerWidth;

    H = window.innerHeight;

    DPR = Math.min(
        window.devicePixelRatio || 1,
        2
    );

    canvas.width = Math.round(W * DPR);

    canvas.height = Math.round(H * DPR);

    canvas.style.width = W + "px";

    canvas.style.height = H + "px";

    ctx.setTransform(
        DPR, 0, 0, DPR, 0, 0
    );
}

window.addEventListener("resize", resize);

resize();


// =====================================
// PHOTO UPLOAD
// =====================================

document.getElementById("photo").onchange =
    function (e) {

        const file = e.target.files[0];

        if (!file) return;

        photoReady = false;

        playing = false;

        status.textContent = "Loading portrait...";

        const reader = new FileReader();

        reader.onload = function (event) {

            photo.onload = function () {

                photoReady = true;

                status.textContent =
                    "High quality portrait ready!";
            };

            photo.onerror = function () {

                status.textContent =
                    "Unable to load photograph.";
            };

            photo.src = event.target.result;
        };

        reader.onerror = function () {

            status.textContent =
                "Unable to read photograph.";
        };

        reader.readAsDataURL(file);
    };


// =====================================
// CREATE BACKGROUND BINARY
// =====================================

function createBinary() {

    binary = [];

    for (let i = 0; i < BINARY_COUNT; i++) {

        binary.push({

            x: Math.random(),

            y: Math.random(),

            size: random(5, 10),

            speed: random(0.003, 0.018),

            opacity: random(0.04, 0.20),

            phase: random(0, Math.PI * 2)

        });
    }
}

createBinary();


// =====================================
// DRAW BACKGROUND BINARY
// =====================================

function drawBinary(time) {

    for (const b of binary) {

        const x = b.x * W;

        const y =
            ((b.y + time * b.speed) % 1) * H;

        const glow =
            0.65 +
            Math.sin(time * 1.5 + b.phase) * 0.35;

        ctx.font = `${b.size}px monospace`;

        ctx.fillStyle =
            `rgba(150,200,220,${b.opacity * glow})`;

        const digit =
            Math.sin(time * 0.8 + b.phase) > 0
                ? "1"
                : "0";

        ctx.fillText(digit, x, y);
    }


    // SMALL BINARY CODE SEQUENCES

    ctx.font = "8px monospace";

    for (let i = 0; i < 30; i++) {

        const x = (i * 173.7) % W;

        const y =
            (i * 93.5 + time * 5) % H;

        ctx.fillStyle =
            "rgba(130,190,210,0.09)";

        ctx.fillText(

            i % 2 === 0
                ? "01001101"
                : "10100110",

            x,
            y
        );
    }
}


// =====================================
// CREATE FLOATING GLITTER
// =====================================

function createGlitter() {

    glitterParticles = [];

    for (let i = 0; i < GLITTER_COUNT; i++) {

        glitterParticles.push({

            x: Math.random(),

            y: Math.random(),

            size: random(0.4, 1.5),

            speed: random(0.002, 0.012),

            phase: random(0, Math.PI * 2)

        });
    }
}

createGlitter();


// =====================================
// DRAW FLOATING GLITTER
// =====================================

function drawGlitter(time) {

    for (const p of glitterParticles) {

        const x =
            p.x * W +
            Math.sin(time + p.phase) * 15;

        const y =
            ((p.y - time * p.speed) % 1 + 1)
            % 1 * H;

        const glow =
            0.5 +
            Math.sin(time * 2 + p.phase) * 0.5;

        ctx.fillStyle =
            `rgba(210,240,255,${glow * 0.45})`;

        ctx.fillRect(

            x,
            y,
            p.size,
            p.size
        );

        if (glow > 0.98) {

            ctx.fillStyle =
                "rgba(230,250,255,0.45)";

            ctx.fillRect(x - 3, y, 7, 0.6);

            ctx.fillRect(x, y - 3, 0.6, 7);
        }
    }
}


// =====================================
// CONVERT PHOTO INTO HIGH QUALITY PIXELS
// =====================================

function createParticles() {

    particles = [];

    const buffer =
        document.createElement("canvas");

    const bctx =
        buffer.getContext("2d");

    const SIZE = SAMPLE_SIZE;

    buffer.width = SIZE;

    buffer.height = SIZE;


    // MAINTAIN ORIGINAL PHOTO ASPECT RATIO

    const ratio = Math.min(

        SIZE / photo.width,

        SIZE / photo.height
    );

    const imageWidth = photo.width * ratio;

    const imageHeight = photo.height * ratio;

    const offsetX = (SIZE - imageWidth) / 2;

    const offsetY = (SIZE - imageHeight) / 2;

    bctx.imageSmoothingEnabled = true;

    bctx.imageSmoothingQuality = "high";


    // SAMPLE PHOTO USING AN INVISIBLE CANVAS

    bctx.drawImage(

        photo,

        offsetX,

        offsetY,

        imageWidth,

        imageHeight
    );

    const imageData =
        bctx.getImageData(
            0, 0, SIZE, SIZE
        ).data;


    // AUTOMATIC PIXEL SPACING

    sampleStep = Math.max(

        2,

        Math.ceil(
            Math.sqrt(
                imageWidth *
                imageHeight /
                PARTICLE_COUNT
            )
        )
    );


    // READ EVERY SAMPLED PIXEL

    for (
        let y = 0;
        y < SIZE;
        y += sampleStep
    ) {

        for (
            let x = 0;
            x < SIZE;
            x += sampleStep
        ) {

            const index =
                (y * SIZE + x) * 4;

            const r = imageData[index];

            const g = imageData[index + 1];

            const b = imageData[index + 2];

            const alpha = imageData[index + 3];

            const brightness =

                r * 0.299 +

                g * 0.587 +

                b * 0.114;


            // IGNORE TRANSPARENT PIXELS

            if (alpha < 100) {

                continue;
            }


            // IGNORE ONLY ALMOST BLACK PIXELS

            if (brightness < 3) {

                continue;
            }


            // NORMALIZED PHOTO POSITIONS

            const nx =
                (x - offsetX) / imageWidth;

            const ny =
                (y - offsetY) / imageHeight;


            // APPROXIMATE EYE DETECTION

            const leftEye =
                Math.abs(nx - LEFT_EYE_X) < 0.065;

            const rightEye =
                Math.abs(nx - RIGHT_EYE_X) < 0.065;

            const isEye =

                (leftEye || rightEye) &&

                Math.abs(ny - EYE_Y) < 0.025;


            // APPROXIMATE HAIR REGION

            const isHair =

                ny < HAIR_LINE ||

                (
                    ny < 0.65 &&

                    (nx < 0.12 || nx > 0.88)
                );


            // IMPROVE PIXEL BRIGHTNESS

            const red = Math.min(
                255,
                Math.round(r * BRIGHTNESS)
            );

            const green = Math.min(
                255,
                Math.round(g * BRIGHTNESS)
            );

            const blue = Math.min(
                255,
                Math.round(b * BRIGHTNESS)
            );


            // CREATE PARTICLE

            particles.push({

                tx: x / SIZE - 0.5,

                ty: y / SIZE - 0.5,

                sx: Math.random(),

                sy: Math.random(),

                r: red,

                g: green,

                b: blue,

                color:
                    `rgb(${red},${green},${blue})`,

                alpha: alpha / 255,

                isEye: isEye,

                isHair: isHair,

                eyeCenter:
                    (offsetY + EYE_Y * imageHeight)
                    / SIZE - 0.5,

                delay: random(0, 1.5),

                phase: random(0, Math.PI * 2),

                curveX: random(-160, 160),

                curveY: random(-160, 160)

            });
        }
    }

    return particles.length > 0;
}


// =====================================
// PORTRAIT SIZE
// =====================================

function getPortraitSize() {

    return Math.min(

        W * 0.90,

        H * 0.84
    );
}


// =====================================
// DRAW HIGH QUALITY PIXEL PORTRAIT
// =====================================

function drawParticles(time) {

    const portraitSize = getPortraitSize();

    const centerX = W / 2;

    const centerY = H / 2;


    // PIXEL SIZE BASED ON ACTUAL SPACING

    const pixelSpacing =

        sampleStep /

        SAMPLE_SIZE *

        portraitSize;

    const finalPixelSize =

        pixelSpacing * PIXEL_FILL;


    // EYE BLINKING

    const blink = 0;

    ctx.font = "8px monospace";


    for (let i = 0; i < particles.length; i++) {

        const p = particles[i];


        // PARTICLES APPEAR FROM DARKNESS

        const appear = smooth(

            (time - p.delay) / 2
        );

        if (appear <= 0) continue;


        // PARTICLES ASSEMBLE INTO PORTRAIT

        const progress = smooth(

            (time - 3 - p.delay) / 5.5
        );


        // FINAL PARTICLE POSITION

        let targetX =

            centerX +

            p.tx * portraitSize;

        let targetY =

            centerY +

            p.ty * portraitSize;


        // GENTLE HAIR MOVEMENT



        // EYE BLINKING EFFECT

        if (p.isEye) {

            const eyeY =

                centerY +

                p.eyeCenter * portraitSize;

            targetY =

                eyeY +

                (targetY - eyeY) *

                (1 - blink * 0.85);
        }


        // RANDOM SCATTERED POSITION

        const startX = p.sx * W;

        const startY = p.sy * H;

        const curve =

            Math.sin(progress * Math.PI);


        // SMOOTH PARTICLE MOVEMENT

        const x =

            lerp(startX, targetX, progress) +

            p.curveX * curve +

            Math.sin(time + p.phase) *

            15 * (1 - progress);

        const y =

            lerp(startY, targetY, progress) +

            p.curveY * curve +

            Math.cos(time + p.phase) *

            15 * (1 - progress);


        // CONTROLLED GLITTERING

        const glitter =

            0.92 +

            Math.sin(
                time * 3 + p.phase
            ) * 0.08;

        let opacity =

            appear *

            glitter *

            p.alpha;


        // SLIGHT EYE DARKENING

        if (p.isEye) {

            opacity *=

                1 - blink * 0.45 * progress;
        }


        // SILVER PARTICLES TRANSFORM INTO
        // ORIGINAL PHOTO COLOURS

        if (progress < 1) {

            const r = Math.round(
                lerp(210, p.r, progress)
            );

            const g = Math.round(
                lerp(235, p.g, progress)
            );

            const b = Math.round(
                lerp(255, p.b, progress)
            );

            ctx.fillStyle =
                `rgb(${r},${g},${b})`;

        } else {

            ctx.fillStyle = p.color;
        }

        ctx.globalAlpha = opacity;


        // PIXEL SIZE TRANSFORMATION

        const pixelSize = lerp(

            1.3,

            finalPixelSize,

            progress
        );


        // DRAW BINARY DIGITS

        if (

            (i % 12 === 0 && progress < 0.85) ||

            (i % 350 === 0 && progress >= 0.85)

        ) {

            const digit =

                Math.sin(
                    time * 2 + p.phase
                ) > 0

                    ? "1"

                    : "0";

            ctx.fillText(digit, x, y);

        } else {


            // DRAW INDIVIDUAL PIXEL

            ctx.fillRect(

                x - pixelSize / 2,

                y - pixelSize / 2,

                pixelSize,

                pixelSize
            );
        }


        // SMALL PARTICLE GLOW

        if (i % 30 === 0) {

            ctx.globalAlpha = opacity * 0.10;

            ctx.fillRect(

                x - pixelSize,

                y - pixelSize,

                pixelSize * 2,

                pixelSize * 2
            );
        }


        // STAR-LIKE GLITTERING

        if (

            i % 137 === 0 &&

            glitter > 0.998

        ) {

            ctx.globalAlpha = opacity * 0.65;

            ctx.fillStyle =
                "rgb(235,250,255)";

            ctx.fillRect(

                x - 3,

                y,

                7,

                0.6
            );

            ctx.fillRect(

                x,

                y - 3,

                0.6,

                7
            );
        }
    }

    ctx.globalAlpha = 1;
}


// =====================================
// MAIN ANIMATION ENGINE
// =====================================

function animate(now) {

    const time = playing

        ? (now - startTime) / 1000

        : now / 1000;


    // PURE BLACK BACKGROUND

    ctx.globalAlpha = 1;

    ctx.fillStyle = "#000000";

    ctx.fillRect(0, 0, W, H);


    // CONTINUOUS BINARY BACKGROUND

    drawBinary(time);


    if (playing) {


        // CINEMATIC ZOOM

        const zoom =

            1 +

            (MAX_ZOOM - 1) *

            smooth((time - 10) / 5);


        // SUBTLE BREATHING MOVEMENT

        const breathing =

            1 +

            Math.sin(time * 1.2) *

            0.002 *

            smooth((time - 10) / 5);

        ctx.save();

        ctx.translate(W / 2, H / 2);

        ctx.scale(

            zoom * breathing,

            zoom * breathing
        );

        ctx.translate(-W / 2, -H / 2);


        // ONLY DRAW PIXELS
        // NEVER DRAW THE ORIGINAL PHOTO

        drawParticles(time);

        ctx.restore();


        // CONTINUOUS FLOATING GLITTER

        drawGlitter(time);
    }

    requestAnimationFrame(animate);
}


// =====================================
// START ANIMATION
// =====================================

function startAnimation() {

    if (!photoReady) {

        status.textContent =
            "Please upload a portrait first.";

        return;
    }

    if (!createParticles()) {

        status.textContent =
            "Please choose a brighter photograph.";

        return;
    }

    menu.style.display = "none";

    startTime = performance.now();

    playing = true;
}


// =====================================
// FULLSCREEN
// =====================================

async function toggleFullscreen() {

    try {

        if (!document.fullscreenElement) {

            await document.documentElement
                .requestFullscreen();

        } else {

            await document.exitFullscreen();
        }

    } catch (error) {

        status.textContent =
            "Press F11 for fullscreen.";
    }
}


// =====================================
// BUTTON CONTROLS
// =====================================

document.getElementById("start").onclick =

    startAnimation;

document.getElementById("fullscreen").onclick =

    toggleFullscreen;


// =====================================
// KEYBOARD CONTROLS
// =====================================

document.addEventListener(

    "keydown",

    function (e) {

        const key = e.key.toLowerCase();


        // REPLAY

        if (key === "r") {

            startAnimation();
        }


        // FULLSCREEN

        if (key === "f") {

            toggleFullscreen();
        }


        // RETURN TO MENU

        if (key === "m") {

            playing = false;

            menu.style.display = "block";
        }


        // RESTART USING SPACE

        if (e.code === "Space") {

            e.preventDefault();

            startAnimation();
        }
    }
);


// =====================================
// RUN ANIMATION
// =====================================

requestAnimationFrame(animate);
