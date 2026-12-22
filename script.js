const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // you play audio through this
const canvas = document.getElementById("canvas"); // the tag we draw our visualizer to
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;

    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const fishImage = new Image();
fishImage.src = "flying_fish.png";

const fishArray = Array.from({ length: 8 }, () => ({
    x: Math.random() * window.innerWidth,
    speed: 1 + Math.random() * 2,
    depth: 0.3 + Math.random() * 0.5,
    width: 36,
    height: 22
}));

file.onchange = () => { // makes the function run whenever you upload a file
    if (!file.files.length) return; // only run if a file was selected

    audio.src = URL.createObjectURL(file.files[0]); // turn your audio into usable data for your script
};

audio.onplay = () => { // upon playing the song
    if (!audioCtx) { // make sure everything is only initialized once
        audioCtx = new AudioContext(); // if the browser-audio connection doesn't exist, create it!

        const source = audioCtx.createMediaElementSource(audio); // audio source
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer); // connect analyzer to the audio 
        analyzer.connect(audioCtx.destination); // send to your speakers

        analyzer.fftSize = 128; // scary fast fourier transform, the math that lets this happen
        analyzer.smoothingTimeConstant = 0.8;

        data = new Uint8Array(analyzer.frequencyBinCount); // array of frequencies!

        draw();
    }

    audioCtx.resume();
};

function spawnFish(canvasWidth, canvasHeight) {
    const barWidth = canvasWidth / data.length

    for (const fish of fishArray) {
        fish.x += fish.speed;
        if (fish.x > canvasWidth + 50) fish.x = - 50;
        
        const barIndex = Math.max(0, Math.min(data.length - 1, Math.floor(fish.x / barWidth)));
        const volume = data[barIndex] / 255;
        const barHeight = volume * canvasHeight;

        if (barHeight > 2) {
            const fishHeight = canvasHeight - (barHeight * fish.depth);

            const drawWidth = fish.width * (1 + volume * 0.8);
            const drawHeight = fish.height * (1 + volume * 0.5);

            ctx.drawImage(
                fishImage,
                fish.x - drawWidth / 2,
                fishHeight - drawHeight / 2,
                drawWidth,
                drawHeight
            );
        }
    }
}

function draw() { // define a function called 'draw'
    analyzer.getByteFrequencyData(data);

    const canvasWidth = window.innerWidth;
    const canvasHeight = window.innerHeight;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight); // clear any other rectangles

    const barWidth = canvasWidth / data.length; // define a bar width

    spawnFish(canvasWidth, canvasHeight);

    for (let i = 0; i < data.length; i++) { // loop through all frequencies in our data
        const height = (data[i] / 255) * canvasHeight;;

        //ctx.fillStyle = `hsl(${i / data.length * 360 + 5}, 80%, 60%, 0.5)`;
        ctx.fillStyle = "#42a3b299";
        ctx.fillRect(
            i * barWidth,
            canvasHeight - height,
            barWidth, //- 1,
            height
        ); // create one bar!
    }
    
    requestAnimationFrame(draw);
}