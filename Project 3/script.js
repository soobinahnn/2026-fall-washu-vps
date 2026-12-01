
const $ = id => document.getElementById(id);
const SVG_NS = "http://www.w3.org/2000/svg";

let mode = "both";
let preview = null;
let playTimer = null;

const sunrise = 6;
const sunset = 19;

const palettes = [
    { hour: 0, colors: ["#020509", "#07172D", "#10243E", "#09182B", "#9EBBD8", "#020509"] },
    { hour: 2, colors: ["#000000", "#050B18", "#101C33", "#182942", "#829AB8", "#000000"] },
    { hour: 4, colors: ["#11182D", "#293550", "#504E70", "#77788D", "#B9C7E1", "#1C2945"] },
    { hour: 5, colors: ["#26334F", "#535D83", "#9A879D", "#C4A1AC", "#E4DCEB", "#494C68"] },
    { hour: 6, colors: ["#736D9B", "#B9A0AE", "#EBA3A0", "#F9D5A0", "#FFF2CE", "#A56C7B"] },
    { hour: 7, colors: ["#B5B9D9", "#F0B7AC", "#F6C4A3", "#F8DF9A", "#FFF8E8", "#C58D82"] },
    { hour: 8, colors: ["#8CCBE5", "#B8DDEB", "#D8E8D7", "#F7DFAC", "#FFF8E8", "#5895B6"] },
    { hour: 10, colors: ["#C5EFFA", "#91D9F5", "#4DB7EA", "#178ED6", "#E6FAFF", "#298EC7"] },
    { hour: 12, colors: ["#B5E9FA", "#91D9F5", "#52B9ED", "#168FD9", "#F0FCFF", "#268FCB"] },
    { hour: 14, colors: ["#83CDEB", "#249FE5", "#187FB9", "#06486E", "#C9F0FF", "#146BA5"] },
    { hour: 16, colors: ["#429DD2", "#249FE5", "#227DA9", "#06486E", "#E6F9FF", "#104B73"] },
    { hour: 17, colors: ["#7299C1", "#9BB6CE", "#D9C5A0", "#F2CF9A", "#FFF2D0", "#8079A2"] },
    { hour: 18, colors: ["#8079A2", "#B58FA7", "#E6A28F", "#FFB66E", "#FFE7A4", "#A56C7B"] },
    { hour: 19, colors: ["#594B70", "#A56C7B", "#E88C68", "#FF984F", "#FFF3B1", "#625777"] },
    { hour: 20, colors: ["#252F58", "#594B70", "#7D638E", "#A56C7B", "#D6C9F0", "#263553"] },
    { hour: 21, colors: ["#103B68", "#17466F", "#102E53", "#061528", "#D0E8FF", "#09213D"] },
    { hour: 22, colors: ["#061528", "#102E53", "#153251", "#07172D", "#BBDDF7", "#030509"] },
    { hour: 24, colors: ["#020509", "#07172D", "#10243E", "#09182B", "#9EBBD8", "#020509"] }
];

function clamp(value, min = 0, max = 1) {
    return Math.max(min, Math.min(max, value));
}

function smoothstep(start, end, value) {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
}

function mixColor(a, b, amount) {
    amount = clamp(amount);

    const channels = [1, 3, 5].map(index => {
        const start = parseInt(a.slice(index, index + 2), 16);
        const end = parseInt(b.slice(index, index + 2), 16);

        return Math.round(start + (end - start) * amount)
            .toString(16)
            .padStart(2, "0");
    });

    return "#" + channels.join("");
}

function getPalette(hour) {
    let index = palettes.findIndex(p => p.hour > hour);

    if (index === -1) {
        index = palettes.length - 1;
    }

    const previous = palettes[Math.max(0, index - 1)];
    const next = palettes[index];

    const duration = next.hour - previous.hour;

    const amount = duration === 0
        ? 0
        : (hour - previous.hour) / duration;

    return previous.colors.map((color, i) =>
        mixColor(color, next.colors[i], amount)
    );
}

function setGradient(id, colors) {
    $(id).querySelectorAll("stop").forEach((stop, i) => {
        if (colors[i]) {
            stop.setAttribute("stop-color", colors[i]);
        }
    });
}

const starCount = 42;

function createStars() {
    $("stars").replaceChildren();

    for (let i = 0; i < starCount; i++) {
        const angle = i * 2.399963;
        const radius = 45 + Math.sqrt(i) * 47;

        const x = 426 + Math.cos(angle) * radius;
        const y = 155 + Math.sin(angle) * radius;

        let star;

        if (i % 7 === 0) {
            star = document.createElementNS(SVG_NS, "path");

            const size = 5;

            star.setAttribute("d", `
                M ${x} ${y - size}
                Q ${x + 1} ${y - 1} ${x + size} ${y}
                Q ${x + 1} ${y + 1} ${x} ${y + size}
                Q ${x - 1} ${y + 1} ${x - size} ${y}
                Q ${x - 1} ${y - 1} ${x} ${y - size}
            `);

            star.setAttribute("opacity", "0.9");

        } else {
            star = document.createElementNS(SVG_NS, "circle");

            star.setAttribute("cx", x);
            star.setAttribute("cy", y);
            star.setAttribute("r", 0.9 + (i % 3) * 0.5);
            star.setAttribute("opacity", 0.3 + (i % 5) * 0.12);
        }

        star.setAttribute("fill", "#E4ECFF");

        $("stars").appendChild(star);
    }

    const polaris = document.createElementNS(SVG_NS, "circle");

    polaris.setAttribute("cx", "426");
    polaris.setAttribute("cy", "155");
    polaris.setAttribute("r", "3.5");
    polaris.setAttribute("fill", "#FFF4DE");

    $("stars").appendChild(polaris);
}

createStars();

const starElements = Array.from($("stars").children);
const polaris = starElements[starElements.length - 1];
const rotatingStars = starElements.slice(0, -1);

const originalOpacity = rotatingStars.map(star =>
    Number(star.getAttribute("opacity") || 1)
);

function getCelestialPosition(hour) {
    const isDay = hour >= sunrise && hour < sunset;

    let progress;

    if (isDay) {
        progress = (hour - sunrise) / (sunset - sunrise);
    } else {
        const nightDuration = 24 - sunset + sunrise;

        progress = ((hour - sunset + 24) % 24) / nightDuration;
    }

    progress = clamp(progress);

    const elevation = Math.sin(Math.PI * progress);

    const x = 55 + progress * 742;
    const y = 350 - elevation * 285;

    return {
        isDay,
        progress,
        elevation,
        x,
        y
    };
}

function updateSky(palette) {
    setGradient("sky", [
        palette[0],
        palette[1],
        palette[2],
        palette[3]
    ]);
}

function updateCelestial(position) {
    const { isDay, elevation, x, y } = position;

    $("orb").setAttribute("transform", `translate(${x} ${y})`);

    $("sun").style.opacity = isDay ? 1 : 0;
    $("moon").style.opacity = isDay ? 0 : 1;

    $("sunLight").setAttribute(
        "stop-color",
        mixColor("#FFD08A", "#FFFCE8", elevation)
    );

    $("sunDark").setAttribute(
        "stop-color",
        mixColor("#F39A55", "#FFE6A8", elevation)
    );

    $("halo").setAttribute(
        "r",
        isDay ? 200 - elevation * 70 : 95
    );

    const glowColor = isDay
        ? mixColor("#FFB66E", "#FFF8DD", elevation)
        : "#B5CEFF";

    const glowStops = $("glow").querySelectorAll("stop");

    glowStops.forEach(stop => {
        stop.setAttribute("stop-color", glowColor);
    });

    glowStops[0].setAttribute(
        "stop-opacity",
        isDay ? 0.42 : 0.18
    );

    $("orb").style.opacity = 0.35 + elevation * 0.65;
}

function updateLighting(palette, position) {
    const highlight = palette[4];
    const shadowColor = palette[5];

    const { x, y, elevation, isDay } = position;

    $("metal").setAttribute("x1", x);
    $("metal").setAttribute("y1", y);
    $("metal").setAttribute("x2", 852 - x);
    $("metal").setAttribute("y2", 393 - y);

    setGradient("metal", [
        highlight,
        mixColor(highlight, palette[2], 0.45),
        shadowColor,
        mixColor(highlight, palette[1], 0.25),
        shadowColor
    ]);

    setGradient("glass", [
        highlight,
        palette[1],
        palette[2],
        shadowColor
    ]);

    const fillStops = $("glass").querySelectorAll("stop");

    fillStops[0].setAttribute(
        "stop-opacity",
        isDay ? 0.65 : 0.22
    );

    fillStops[1].setAttribute(
        "stop-opacity",
        isDay ? 0.25 : 0.10
    );

    fillStops[2].setAttribute(
        "stop-opacity",
        isDay ? 0.12 : 0.04
    );

    fillStops[3].setAttribute(
        "stop-opacity",
        isDay ? 0.55 : 0.20
    );

    const shadowDistance = isDay
        ? 5 + (1 - elevation) * 10
        : 3;

    const dx = (426 - x) / 426 * shadowDistance;
    const dy = (196 - y) / 196 * shadowDistance;

    $("shadow").setAttribute("dx", dx);
    $("shadow").setAttribute("dy", dy);

    $("shadow").setAttribute(
        "stdDeviation",
        isDay ? 5 + (1 - elevation) * 7 : 5
    );

    $("shadow").setAttribute("flood-color", shadowColor);

    $("shadow").setAttribute(
        "flood-opacity",
        isDay ? 0.28 : 0.12
    );
}

function updateStars(hour) {
    const nightHour = hour < sunrise ? hour + 24 : hour;

    const dawnFade = 1 - smoothstep(28.5, 30, nightHour);

    $("stars").style.opacity = 1;

    $("stars").setAttribute(
        "transform",
        `rotate(${hour * 15} 426 155)`
    );

    polaris.style.opacity =
        smoothstep(19.05, 19.15, nightHour) * dawnFade;

    rotatingStars.forEach((star, i) => {
        let start;
        let end;
        let brightness = originalOpacity[i];

        if (i === 0) {
            start = 19.2;
            end = 19.3;
            brightness = 0.95;

        } else if (i === 1) {
            start = 19.35;
            end = 19.5;
            brightness = 0.95;

        } else {
            start = 19.75 + (i - 2) / 39 * 2;
            end = start + 0.25;
        }

        const visibility =
            smoothstep(start, end, nightHour) * dawnFade;

        star.style.opacity = visibility * brightness;
    });
}

function getNumberOpacity(hour) {
    if (hour >= sunset) {
        return 1 - smoothstep(sunset, 21, hour);
    }

    if (hour < 4.5) {
        return 0;
    }

    if (hour < sunrise) {
        return smoothstep(4.5, sunrise, hour);
    }

    return 1;
}

function updateVisibility(hour) {
    if (mode === "numbers") {
        $("digits").style.opacity = 1;
        $("celestial").style.opacity = 0;
        $("border").style.opacity = 0.85;

    } else if (mode === "celestial") {
        $("digits").style.opacity = 0;
        $("celestial").style.opacity = 1;
        $("border").style.opacity = 0.3;

    } else {
        const visibility = getNumberOpacity(hour);

        $("digits").style.opacity = visibility;
        $("celestial").style.opacity = 1;
        $("border").style.opacity = 0.3 + visibility * 0.55;
    }
}

function formatTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const displayHour = hours % 12 || 12;

    const displayMinutes = String(
        Math.floor(minutes % 60)
    ).padStart(2, "0");

    return `${displayHour}:${displayMinutes}`;
}

function updateNumbers(minutes) {
    $("digits").textContent = formatTime(minutes);
    $("digits").removeAttribute("textLength");

    const textWidth = $("digits").getComputedTextLength();

    if (textWidth > 755) {
        $("digits").setAttribute("textLength", "755");
        $("digits").setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
}

function currentMinutes() {
    const now = new Date();

    return now.getHours() * 60
        + now.getMinutes()
        + now.getSeconds() / 60;
}

function update() {
    const minutes = preview !== null
        ? preview
        : currentMinutes();

    const hour = minutes / 60;

    const palette = getPalette(hour);
    const position = getCelestialPosition(hour);

    updateSky(palette);
    updateCelestial(position);
    updateLighting(palette, position);
    updateStars(hour);
    updateNumbers(minutes);
    updateVisibility(hour);

    $("preview").value = Math.floor(minutes);

    $("previewLabel").textContent =
        `${formatTime(minutes)} ${hour >= 12 ? "PM" : "AM"}`;

    $("live").classList.toggle("active", preview === null);
}

const clock = $("clock");
const controls = $("controls");

document.body.appendChild(clock);
document.body.appendChild(controls);

controls.innerHTML = `
    <div class="mode-controls">
        <button data-mode="numbers">Numbers</button>
        <button data-mode="celestial">Celestial</button>
        <button data-mode="both" class="active">Both</button>
    </div>

    <div class="time-controls">
        <button id="playDay" aria-label="Play day">▶</button>

        <span id="previewLabel"></span>

        <input
            id="preview"
            type="range"
            min="0"
            max="1439"
            step="1"
            aria-label="Time of day"
        >

        <button id="live">Live</button>
        <button id="hidePanel">Hide</button>
    </div>
`;

function setMode(nextMode) {
    mode = nextMode;

    document.querySelectorAll("[data-mode]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.mode === mode
        );
    });

    update();
}

function stopPlayback() {
    clearInterval(playTimer);
    playTimer = null;

    $("playDay").textContent = "▶";
    $("playDay").setAttribute("aria-label", "Play day");
}

function togglePlayback() {
    if (playTimer !== null) {
        stopPlayback();
        return;
    }

    if (preview === null) {
        preview = currentMinutes();
    }

    $("playDay").textContent = "Ⅱ";
    $("playDay").setAttribute("aria-label", "Pause");

    playTimer = setInterval(() => {
        preview = (preview + 1) % 1440;
        update();
    }, 50);
}

function toggleControls() {
    if (controls.contains(document.activeElement)) {
        document.activeElement.blur();
    }

    document.body.classList.toggle("controls-hidden");
}

document.querySelectorAll("[data-mode]").forEach(button => {
    button.addEventListener("click", () => {
        setMode(button.dataset.mode);
    });
});

$("preview").addEventListener("input", event => {
    stopPlayback();
    preview = Number(event.target.value);
    update();
});

$("live").addEventListener("click", () => {
    stopPlayback();
    preview = null;
    update();
});

$("playDay").addEventListener("click", togglePlayback);

$("hidePanel").addEventListener("click", toggleControls);

document.addEventListener("keydown", event => {
    if (event.key.toLowerCase() === "p") {
        event.preventDefault();
        toggleControls();
        return;
    }

    if (event.key === "Escape") {
        document.body.classList.add("controls-hidden");
        document.activeElement.blur();
        return;
    }

    if (event.target.tagName === "INPUT") {
        return;
    }

    if (event.key === "ArrowUp") {
        event.preventDefault();
        setMode("numbers");
    }

    if (event.key === "ArrowDown") {
        event.preventDefault();
        setMode("celestial");
    }

    if (event.code === "Space" && event.target.tagName !== "BUTTON") {
        event.preventDefault();
        setMode("both");
    }
});

clock.addEventListener("dblclick", () => {
    setMode("both");
});

let touchStartX = 0;
let touchStartY = 0;
let touchStartTime = 0;

clock.addEventListener("touchstart", event => {
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
    touchStartTime = Date.now();
}, { passive: true });

clock.addEventListener("touchend", event => {
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;

    if (
        Math.abs(dx) < 15 &&
        Math.abs(dy) < 15 &&
        Date.now() - touchStartTime > 600
    ) {
        toggleControls();
        return;
    }

    if (Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx)) {
        setMode(dy < 0 ? "numbers" : "celestial");
    }
}, { passive: true });

document.fonts.ready.then(update);

setMode("both");

setInterval(() => {
    if (playTimer === null) {
        update();
    }
}, 1000);
