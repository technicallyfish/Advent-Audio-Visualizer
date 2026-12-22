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

function draw() { // define a function called 'draw'
    analyzer.getByteFrequencyData(data);

    const canvasWidth = window.innerWidth;
    const canvasHeight = window.innerHeight;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight); // clear any other rectangles

    const barWidth = canvasWidth / data.length; // define a bar width

    for (let i = 0; i < data.length; i++) { // loop through all frequencies in our data
        const height = (data[i] / 255) * canvasHeight;;

        ctx.fillStyle = `hsl(${i / data.length * 360 + 5}, 80%, 60%)`;
        ctx.fillRect(
            i * barWidth,
            canvasHeight - height,
            barWidth, //- 1,
            height
        ); // create one bar!
    }
    
    requestAnimationFrame(draw);
}