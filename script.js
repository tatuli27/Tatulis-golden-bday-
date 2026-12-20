
let audioContext;

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxQ1Ln6vvLFJd_jTX9DkOSr1f4wx1UniZGZ4nL3V3eKbqH-IhNo6hj8YrjZisUkEiGG/exec";

function sound(frequency, duration, type = "sine", volume = 0.12) {
    try {
        audioContext = audioContext || new (
            window.AudioContext || window.webkitAudioContext
        )();

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(volume, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
        console.log(error);
    }
}


// OPEN ENVELOPE

function openInvitation() {
    const envelope = document.querySelector(".envelope");

    if (envelope.classList.contains("open")) return;

    envelope.classList.add("open");

    sound(523, 0.2);
    setTimeout(() => sound(659, 0.3), 180);

    setTimeout(() => {
        document.getElementById("envelope-screen").classList.add("hidden");
        document.getElementById("invitation").classList.remove("hidden");
    }, 1100);
}


// PLUS ONE

const attendance = document.getElementById("attendance");

attendance.addEventListener("change", function () {
    const box = document.getElementById("plusOneBox");

    if (this.value === "yes") {
        box.classList.remove("hidden");
    } else {
        box.classList.add("hidden");
    }
});


// FIREWORKS — ONLY AFTER SUBMIT

function launchFireworks() {
    const canvas = document.getElementById("fireworks");
    const ctx = canvas.getContext("2d");

    canvas.classList.remove("hidden");

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = [
        "#ffd700",
        "#ff69b4",
        "#ffffff",
        "#ff4500",
        "#00ffff",
        "#c084fc"
    ];

    function explosion(x, y) {
        sound(100, 0.35, "triangle", 0.2);

        for (let i = 0; i < 80; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 5 + 2;

            particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                alpha: 1,
                color: colors[Math.floor(Math.random() * colors.length)],
                size: Math.random() * 3 + 1
            });
        }
    }

    explosion(canvas.width * 0.5, canvas.height * 0.35);

    setTimeout(() => explosion(canvas.width * 0.2, canvas.height * 0.3), 500);
    setTimeout(() => explosion(canvas.width * 0.8, canvas.height * 0.3), 1000);
    setTimeout(() => explosion(canvas.width * 0.5, canvas.height * 0.65), 1500);

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];

            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.035;
            p.alpha -= 0.012;

            ctx.globalAlpha = Math.max(p.alpha, 0);
            ctx.fillStyle = p.color;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();

            if (p.alpha <= 0) {
                particles.splice(i, 1);
            }
        }

        ctx.globalAlpha = 1;

        if (particles.length > 0) {
            requestAnimationFrame(animate);
        } else {
            canvas.classList.add("hidden");
        }
    }

    animate();
}


// RSVP SUBMIT — GOOGLE SHEETS

document.getElementById("rsvpForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const firstName = document.getElementById("firstName").value.trim();
    const lastName = document.getElementById("lastName").value.trim();
    const answer = attendance.value;
    const plusOne = document.getElementById("plusOne").value.trim();

    if (!firstName || !lastName || !answer) return;

    const submitButton = this.querySelector('button[type="submit"]');

    if (submitButton) {
        submitButton.disabled = true;
    }

    const guest = {
        firstName: firstName,
        lastName: lastName,
        attendance: answer,
        plusOne: answer === "yes" ? plusOne : ""
    };

    try {
        await fetch(GOOGLE_SCRIPT_URL, {
            method: "POST",
            mode: "no-cors",
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify(guest)
        });

        document.getElementById("invitation").classList.add("hidden");

        document.getElementById("guestGreeting").textContent =
            answer === "yes"
                ? firstName + ", SEE YOU THERE!"
                : firstName + ", WE'LL MISS YOU!";

        document.getElementById("successScreen").classList.remove("hidden");

        setTimeout(launchFireworks, 500);

    } catch (error) {
        console.error("RSVP error:", error);
        alert("პასუხის გაგზავნა ვერ მოხერხდა. გთხოვ, თავიდან სცადე.");

        if (submitButton) {
            submitButton.disabled = false;
        }
    }
});
