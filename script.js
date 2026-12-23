const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // you play audio through this
const canvas = document.getElementById("canvas"); // the tag we draw our visualizer to
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

const scoreTrashDisplay = document.getElementById("good-score");
const scoreFishDisplay = document.getElementById("bad-score");
let scoreTrash = 0;
let scoreFish = 0;

const scoreTrashFinalDisplay = document.getElementById("final-good-score");
const scoreFishFinalDisplay = document.getElementById("final-bad-score");
const scoreTotalDisplay = document.getElementById("total-score");

const endScreen = document.getElementById("end-screen");
const playAgain = document.getElementById("play-again");

const winScreen = document.getElementById("win-screen");
const vibe = document.getElementById("vibe");
const restart = document.getElementById("restart");

const vibeStatus = document.getElementById("vibe-status");

let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data

let fishCount = 25;
let trashCount = 1;
let trashCountMax = 16;

const totalScoreTrashFinalDisplay = document.getElementById("total-final-good-score");
const totalScoreFishFinalDisplay = document.getElementById("total-final-bad-score");
const totalScoreTotalDisplay = document.getElementById("total-total-score");

let totalTotalScore = 0;
let totalFishScore = 0;
let totalTrashScore = 0;

let totalFishCount = 0;
let totalTrashCount = 0;

const fishImageCount = 4;
const trashImageCount = 3;

const fishImages = loadImages("fish", fishImageCount);
const trashImages = loadImages("trash", trashImageCount);

let fishArray = spawnStuff(fishCount, fishImages);
let trashArray = spawnStuff(trashCount, trashImages);

const uploadLabel = document.querySelector("#upload-button");
const songNameDisplay = document.getElementById("song-name");

const preset = document.getElementById("preset-button");

function siteHandler() {
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();
}

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;

    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function loadImages(type, count) {
    const images = [];
    for (let i = 0; i < count; i++) {
        const image = new Image();
        image.src = `${type}${i}.png`;
        images.push(image);
    }
    return images;
}

function spawnStuff(count, imageSelection) {
    const stuff = [];
    for (let i = 0; i < count; i++) {
        const randomIndex = Math.floor(Math.random() * imageSelection.length);
        stuff.push({
            image: imageSelection[randomIndex],
            x: Math.random() * window.innerWidth,
            speed: 1 + Math.random() * 2,
            depth: 0.3 + Math.random() * 0.5,
        })
    }
    return stuff;
}

file.onchange = () => { // makes the function run whenever you upload a file
    if (!file.files.length) return; // only run if a file was selected

    audio.loop = false;

    const uploadedFile = file.files[0];
    audio.src = URL.createObjectURL(file.files[0]); // turn your audio into usable data for your script
    uploadLabel.textContent = "Change Song";

    formattedName = uploadedFile.name.replace(/\.[^/.]+$/, "");

    if (formattedName.length > 30) {
        songNameDisplay.textContent = (formattedName.slice(0, 30) + "...");
    } else {
        songNameDisplay.textContent = formattedName;
    }
};

audio.onplay = () => { // upon playing the song
    startGame();

    if (!audioCtx) { // make sure everything is only initialized once
        audioCtx = new AudioContext(); // if the browser-audio connection doesn't exist, create it!

        const source = audioCtx.createMediaElementSource(audio); // audio source
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer); // connect analyzer to the audio 
        analyzer.connect(audioCtx.destination); // send to your speakers

        analyzer.fftSize = 128; // scary fast fourier transform, the math that lets this happen
        analyzer.smoothingTimeConstant = 0.9;

        data = new Uint8Array(analyzer.frequencyBinCount); // array of frequencies!

        draw();
    }

    audioCtx.resume();
};

function spawnFish(canvasWidth, canvasHeight) {
    const barWidth = canvasWidth / data.length

    for (const fish of fishArray) {
        if (fish.caught) continue;

        fish.x += fish.speed;
        if (fish.x > canvasWidth + 50) fish.x = -50;
        
        const barIndex = Math.max(0, Math.min(data.length - 1, Math.floor(fish.x / barWidth)));
        const volume = data[barIndex] / 255;
        const barHeight = volume * canvasHeight;

        if (barHeight > 2) {
            fish.y = canvasHeight - (barHeight * fish.depth);
            fish.width = fish.image.naturalWidth * 0.5;
            fish.height = fish.image.naturalHeight * 0.5;
            fish.drawWidth = fish.width * (1 + volume * 0.8);
            fish.drawHeight = fish.height * (1 + volume * 0.5);
            fish.visible = true;

            ctx.drawImage(
                fish.image,
                fish.x - fish.drawWidth / 2,
                fish.y - fish.drawHeight / 2,
                fish.drawWidth,
                fish.drawHeight
            );
        } else {
            fish.visible = false;
        }
    }
}

function spawnTrash(canvasWidth, canvasHeight) {
    const barWidth = canvasWidth / data.length

    for (const trash of trashArray) {
        if (trash.caught) continue;

        trash.x += trash.speed;
        if (trash.x > canvasWidth + 50) trash.x = -50;
        
        const barIndex = Math.max(0, Math.min(data.length - 1, Math.floor(trash.x / barWidth)));
        const volume = data[barIndex] / 255;
        const barHeight = volume * canvasHeight;

        if (barHeight > 2) {
            trash.y = canvasHeight - (barHeight * trash.depth);
            trash.width = trash.image.naturalWidth * 0.5;
            trash.height = trash.image.naturalHeight * 0.5;
            trash.drawWidth = trash.width * (1 + volume * 0.8);
            trash.drawHeight = trash.height * (1 + volume * 0.5);
            trash.visible = true;

            ctx.drawImage(
                trash.image,
                trash.x - trash.drawWidth / 2,
                trash.y - trash.drawHeight / 2,
                trash.drawWidth,
                trash.drawHeight
            );
        } else {
            trash.visible = false;
        }
    }
}

window.addEventListener("pointerdown", (e) => {
    const box = canvas.getBoundingClientRect();
    const mouseX = e.clientX - box.left;
    const mouseY = e.clientY - box.top;

    if (!endScreen.hidden) return;
    if (scoreTrashDisplay.hidden || scoreFishDisplay.hidden) return;

    for (let i = fishArray.length - 1; i >= 0; i--) {
        const fish = fishArray[i];
        if (fish.caught || (!fish.visible)) continue;

        const catchX = Math.abs(mouseX - fish.x) <= fish.drawWidth / 2;
        const catchY = Math.abs(mouseY - fish.y) <= fish.drawHeight / 2;
        
        if (catchX && catchY) {
            fish.caught = true;
            scoreFish++;
            scoreFishDisplay.textContent = `Fish Remaining: ${fishCount - scoreFish} :[`;
            break;
        }
    }

    for (let i = trashArray.length - 1; i >= 0; i--) {
        const trash = trashArray[i];
        if (trash.caught || (!trash.visible)) continue;

        const catchX = Math.abs(mouseX - trash.x) <= trash.drawWidth / 2;
        const catchY = Math.abs(mouseY - trash.y) <= trash.drawHeight / 2;
        
        if (catchX && catchY) {
            trash.caught = true;
            scoreTrash++;
            scoreTrashDisplay.textContent = `Trash Caught: ${scoreTrash}/${trashCount}`;
            
            if (scoreTrash >= trashArray.length) {
                showEndScreen();
            }
            break;
        }
    }
});

window.addEventListener("mousemove", (e) => {
    const box = canvas.getBoundingClientRect();
    const mouseX = e.clientX - box.left;
    const mouseY = e.clientY - box.top;

    if ((!endScreen.hidden) || (scoreTrashDisplay.hidden || scoreFishDisplay.hidden)) {
        document.body.style.cursor = "default";
        return;
    }

    const hoveringFish = fishArray.some(fish =>
        !fish.caught && fish.visible &&
        Math.abs(mouseX - fish.x) <= fish.drawWidth / 2 &&
        Math.abs(mouseY - fish.y) <= fish.drawHeight / 2
    );

    const hoveringTrash = trashArray.some(trash =>
        !trash.caught && trash.visible &&
        Math.abs(mouseX - trash.x) <= trash.drawWidth / 2 &&
        Math.abs(mouseY - trash.y) <= trash.drawHeight / 2
    );

    document.body.style.cursor = (hoveringFish || hoveringTrash) ? "pointer" : "default";
});

playAgain.onclick = () => {
    // fishCount += 5;
    let scoreTotal = scoreTrash - scoreFish;

    // SCORE HISTORY TRACKER
    totalTrashScore += scoreTrash;
    totalFishScore += scoreFish;

    totalFishCount += fishCount;
    totalTrashCount += trashCount;

    if (scoreTotal === scoreTrash) {
        trashCount = Math.floor(trashCount / 2);
    } else if (trashCount > 16 && scoreTotal < scoreTrash) {
        trashCount += 0;
    } else if (scoreTotal < (scoreTrash / 2)) {
        trashCount *= 2;
    } else if (trashCount >= 16) {
        trashCount /= 2;
    } else {
        trashCount += 2;
    }

    if (trashCount > trashCountMax) {
        trashCount = trashCountMax;
    }
    // trashCaught = scoreTrash;
    // trashCount *= 2;

    scoreFish = 0;
    scoreTrash = 0;

    scoreTrashDisplay.textContent = `Trash Caught: 0/${trashCount}`;
    scoreFishDisplay.textContent = `Fish: ${fishCount - scoreFish}`;
    endScreen.hidden = true;
    
    fishArray.length = 0;
    trashArray.length = 0;

    fishArray = spawnStuff(fishCount, fishImages);
    trashArray = spawnStuff(trashCount, trashImages);

    if (trashCount === 0) {
        showWinScreen();
    }
}

function showEndScreen() {
    endScreen.hidden = false;

    netScore = Math.max(0, scoreTrash - scoreFish);
    totalScore = Math.round((netScore / trashCount) * 10 * 10) / 10;

    scoreTrashFinalDisplay.textContent = `Trash Caught: ${scoreTrash}/${trashCount}`;
    scoreFishFinalDisplay.textContent = `Fish Remaining: ${fishCount - scoreFish}/${fishCount}`;
    scoreTotalDisplay.textContent = `Total Score: ${totalScore}/10`;
}

vibe.onclick = () => {
    winScreen.hidden = true;
    scoreTrashDisplay.hidden = true;
    scoreFishDisplay.hidden = true;
    vibeStatus.hidden = false;
}

restart.onclick = () => {
    winScreen.hidden = true;
    
    totalTotalScore = 0;
    totalFishScore = 0;
    totalTrashScore = 0;

    totalFishCount = 0;
    totalTrashCount = 0;

    fishCount = 25;
    trashCount = 1;
    trashCountMax = 16;

    scoreTrashDisplay.textContent = `Trash Caught: 0/${trashCount}`;
    scoreFishDisplay.textContent = `Fish: ${fishCount - scoreFish}`;

    fishArray = spawnStuff(fishCount, fishImages);
    trashArray = spawnStuff(trashCount, trashImages);
}

function showWinScreen() {
    winScreen.hidden = false;

    totalNetScore = Math.max(0, totalTrashScore - totalFishScore);
    totalTotalScore = Math.round((totalNetScore / totalTrashCount) * 10 * 10) / 10;

    totalScoreTrashFinalDisplay.textContent = `Trash Caught: ${totalTrashScore}/${totalTrashCount}`;
    totalScoreFishFinalDisplay.textContent = `Fish Accidently Caught: ${totalFishScore }/${totalFishCount}`;
    totalScoreTotalDisplay.textContent = `Total Score: ${totalTotalScore}/10`;
}

preset.onclick = () => {
    audio.src = "whimsy.wav";
    audio.loop = true;

    uploadLabel.textContent = "Change Song";

    songNameDisplay.textContent = "Whimsy";
    
    audio.play()
}

function draw() { // define a function called 'draw'
    analyzer.getByteFrequencyData(data);

    const canvasWidth = window.innerWidth;
    const canvasHeight = window.innerHeight;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight); // clear any other rectangles

    const barWidth = canvasWidth / data.length; // define a bar width

    spawnTrash(canvasWidth, canvasHeight);
    spawnFish(canvasWidth, canvasHeight);

    ctx.beginPath();
    ctx.moveTo(0, canvasHeight);

    for (let i = 0; i < data.length; i++) { // loop through all frequencies in our data
        const height = (data[i] / 255) * canvasHeight;

        ctx.lineTo(
            i * barWidth,
            canvasHeight - height,
        );
    }

    ctx.lineJoin = "round"
    ctx.fillStyle = "#42a3b299";
    ctx.fill();

    // for (let i = 0; i < data.length; i++) { // loop through all frequencies in our data
    //     const height = (data[i] / 255) * canvasHeight;

    //     //ctx.fillStyle = `hsl(${i / data.length * 360 + 5}, 80%, 60%, 0.5)`;
    //     ctx.fillStyle = "#42a3b299";
    //     ctx.fillRect(
    //         i * barWidth,
    //         canvasHeight - height,
    //         barWidth, //- 1,
    //         height
    //     ); // create one bar!
    // }
    
    requestAnimationFrame(draw);
}

function startGame() {
    if (trashCount === 0) return;
    
    scoreTrashDisplay.hidden = false;
    scoreFishDisplay.hidden = false;

    scoreTrashDisplay.textContent = `Trash Caught: 0/${trashCount}`;
    scoreFishDisplay.textContent = `Fish: ${fishCount - scoreFish}`;
}

siteHandler();