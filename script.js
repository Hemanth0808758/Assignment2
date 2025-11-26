// =========================================================
// TREE TRACKER (your original code — unchanged)
// =========================================================

const form = document.getElementById('treeForm');
const nameInput = document.getElementById('name');
const cityInput = document.getElementById('city');
const countInput = document.getElementById('count');
const successEl = document.getElementById('success');
const totalCounter = document.getElementById('totalCounter');
const leaderboard = document.getElementById('leaderboard');

let currentTotal = 0;

// Autofill name
if (localStorage.getItem('tt_name')) {
    nameInput.value = localStorage.getItem('tt_name');
}

function animateCounter(from, to, duration = 700) {
    const start = performance.now();

    function step(ts) {
        const p = Math.min(1, (ts - start) / duration);
        const val = Math.floor(from + (to - from) * p);
        totalCounter.textContent = val.toLocaleString();
        if (p < 1) requestAnimationFrame(step);
        else currentTotal = to;
    }
    requestAnimationFrame(step);
}

async function fetchStats() {
    try {
        const res = await fetch('stats.php');
        const data = await res.json();
        if (!data.ok) return;
        animateCounter(currentTotal, data.total);
        renderLeaderboard(data.top || []);
    } catch (e) {
        console.error('Failed to fetch stats', e);
    }
}

function renderLeaderboard(top) {
    leaderboard.innerHTML = '';
    if (!top.length) {
        leaderboard.innerHTML = '<div class="leader">No entries yet</div>';
        return;
    }
    top.forEach((p, idx) => {
        const el = document.createElement('div');
        el.className = 'leader';
        el.innerHTML = `
      <div class="name">${idx + 1}. ${escapeHtml(p.name)}</div>
      <div class="trees">${p.trees}</div>`;
        leaderboard.appendChild(el);
    });
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function(m) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[m];
    });
}

form.addEventListener('submit', async(e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const city = cityInput.value.trim();
    const count = parseInt(countInput.value, 10) || 0;

    if (!name || count <= 0) return;

    localStorage.setItem('tt_name', name);

    const formData = new FormData();
    formData.append('name', name);
    formData.append('city', city);
    formData.append('count', String(count));

    try {
        const res = await fetch('submit.php', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.ok) {
            successEl.textContent = 'Thanks — your trees were logged!';
            form.reset();
            nameInput.value = localStorage.getItem('tt_name') || '';
            await fetchStats();
            setTimeout(() => successEl.textContent = '', 3000);
        } else {
            successEl.textContent = 'Submission failed.';
            setTimeout(() => successEl.textContent = '', 3000);
        }
    } catch (err) {
        successEl.textContent = 'Network error.';
        setTimeout(() => successEl.textContent = '', 3000);
    }
});

fetchStats();
setInterval(fetchStats, 15000);

// =========================================================
// MYSTERY CHATBOT (Groq + TTS)
// =========================================================

// open chat when bottle clicked
window.openChat = function() {
    document.getElementById("chat-box").style.display = "block";
    document.getElementById("chat-input").focus();
};

// append messages to chat
function appendChat(who, msg) {
    const area = document.getElementById("chat-area");
    const div = document.createElement("div");
    div.className = "msg";
    div.innerHTML = < strong > $ { who }: < /strong> ${msg};
    area.appendChild(div);
    area.scrollTop = area.scrollHeight;
}

// text-to-speech
function speakMessage(text) {
    const ut = new SpeechSynthesisUtterance(text);
    speechSynthesis.speak(ut);
}

// send chat message
window.sendChatMessage = async function() {
    const input = document.getElementById("chat-input");
    const text = input.value.trim();
    if (!text) return;
    appendChat("You", text);
    input.value = "";

    try {
        const reply = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer YOUR_API_KEY_HERE"
            },
            body: JSON.stringify({
                model: "llama-3.1-8b-instant",
                messages: [{
                        role: "system",
                        content: "You are a mystical hidden Tree Tracker chatbot. Only answer questions related to trees, environment, climate, and this website. If asked anything else, say: 'I only know things related to Tree Tracker.'"
                    },
                    { role: "user", content: text }
                ]
            })
        });

        const data = await reply.json();
        const botText = data.choices ? .[0] ? .message ? .content || "Error.";
        appendChat("Bot", botText);
        speakMessage(botText);

    } catch (err) {
        appendChat("Bot", "Network error, try again.");
    }
}
