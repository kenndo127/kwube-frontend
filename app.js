// =========================================
// ELEMENTS
// =========================================

const micBtn = document.getElementById("micBtn");
const micLabel = document.getElementById("micLabel");
const status = document.getElementById("status");

const transcript = document.getElementById("transcript");

const sendBtn = document.getElementById("sendBtn");
const clearBtn = document.getElementById("clearBtn");

const loadingCard = document.getElementById("loadingCard");

const responseCard = document.getElementById("responseCard");

const jsonCard = document.getElementById("jsonCard");

const errorCard = document.getElementById("errorCard");
const errorMessage = document.getElementById("errorMessage");

const igboTextOutput = document.getElementById("igboText");
const translationOutput = document.getElementById("translation");
const intentOutput = document.getElementById("intent");
const resultOutput = document.getElementById("result");

const jsonOutput = document.getElementById("jsonOutput");

// =========================================
// WEB SPEECH API
// =========================================

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

if (!SpeechRecognition) {

    showError(
        "Your browser does not support the Web Speech API.\n\nPlease use Google Chrome or Microsoft Edge."
    );

    micBtn.disabled = true;

}

const recognition = SpeechRecognition
    ? new SpeechRecognition()
    : null;

if (recognition) {

    recognition.lang = "ig-NG";

    recognition.continuous = false;

    recognition.interimResults = false;

    recognition.maxAlternatives = 1;

}

// =========================================
// STATE
// =========================================

let listening = false;
let processing = false;

// =========================================
// STATUS
// =========================================

function setStatus(text, css) {

    status.textContent = text;

    status.className = "status " + css;

}

function hideError() {

    errorCard.classList.add("hidden");

}

function showError(message) {

    errorMessage.textContent = message;

    errorCard.classList.remove("hidden");

    setStatus("Error", "error-status");

}

function clearResponse() {

    responseCard.classList.add("hidden");

    jsonCard.classList.add("hidden");

}

// =========================================
// LISTEN BUTTON
// =========================================

micBtn.addEventListener("click", () => {

    if (processing) return;

    hideError();

    clearResponse();

    transcript.focus();

    if (!listening) {

        recognition.start();

    }

});

// =========================================
// SPEECH EVENTS
// =========================================

if (recognition) {

    recognition.onstart = () => {

        listening = true;

        micBtn.classList.add("listening");

        micBtn.disabled = true;

        micLabel.textContent = "Listening...";

        setStatus("Listening...", "listening");

    };

    recognition.onend = () => {

        listening = false;

        micBtn.classList.remove("listening");

        micBtn.disabled = false;

        micLabel.textContent = "Click to Start Listening";

        if (transcript.value.trim()) {

            setStatus("Speech Captured", "success");

        } else {

            setStatus("Ready", "ready");

        }

    };

    recognition.onerror = (event) => {

        switch (event.error) {

            case "no-speech":
                showError("No speech was detected.");
                break;

            case "audio-capture":
                showError("No microphone was found.");
                break;

            case "not-allowed":
                showError("Microphone permission was denied.");
                break;

            default:
                showError(event.error);

        }

    };

    recognition.onresult = (event) => {

        const text =
            event.results[0][0].transcript;

        transcript.value = text;

        sendBtn.disabled = false;

    };

}

// =========================================
// ENABLE SEND WHEN USER TYPES
// =========================================

transcript.addEventListener("input", () => {

    sendBtn.disabled =
        transcript.value.trim() === "";

});

// =========================================
// SEND TO KWUBE
// =========================================

sendBtn.addEventListener("click", async () => {

    const text = transcript.value.trim();

    if (!text) {

        showError(
            "Please record or enter some Igbo text."
        );

        return;

    }

    processing = true;

    hideError();

    clearResponse();

    loadingCard.classList.remove("hidden");

    micBtn.disabled = true;

    sendBtn.disabled = true;

    clearBtn.disabled = true;

    setStatus("Sending...", "processing");

    const controller =
        new AbortController();

    const timeout = setTimeout(() => {

        controller.abort();

    }, 20000);

    try {

        const response = await fetch(
            "https://kwube.onrender.com/api/v1/kwube",
            {

                method: "POST",

                headers: {

                    "Content-Type":
                        "application/json"

                },

                body: JSON.stringify({

                    igboText: text

                }),

                signal: controller.signal

            }
        );

        clearTimeout(timeout);

        if (!response.ok) {

            if (response.status === 400)
                throw new Error(
                    "Invalid request."
                );

            if (response.status === 404)
                throw new Error(
                    "Endpoint not found."
                );

            if (response.status === 500)
                throw new Error(
                    "Internal server error."
                );

            throw new Error(
                "HTTP " + response.status
            );

        }

        const data = await response.json();

        igboTextOutput.textContent =
            data.igboText ?? "";

        translationOutput.textContent =
            data.translation ?? "";

        intentOutput.textContent =
            data.intention ?? "";

        resultOutput.textContent =
            data.result ?? "";

        jsonOutput.textContent =
            JSON.stringify(
                data,
                null,
                2
            );

        responseCard.classList.remove(
            "hidden"
        );

        jsonCard.classList.remove(
            "hidden"
        );

        setStatus(
            "Success",
            "success"
        );

    } catch (err) {

        if (err.name === "AbortError") {

            showError(
                "Request timed out.\n\nThe backend may still be waking up."
            );

        } else if (
            err.message ===
            "Failed to fetch"
        ) {

            showError(
                "Unable to connect to the Kwube backend."
            );

        } else {

            showError(err.message);

        }

    } finally {

        processing = false;

        loadingCard.classList.add(
            "hidden"
        );

        micBtn.disabled = false;

        clearBtn.disabled = false;

        sendBtn.disabled =
            transcript.value.trim() === "";

    }

});

// =========================================
// CLEAR
// =========================================

clearBtn.addEventListener("click", () => {

    transcript.value = "";

    sendBtn.disabled = true;

    hideError();

    clearResponse();

    jsonOutput.textContent = "";

    igboTextOutput.textContent = "";

    translationOutput.textContent = "";

    intentOutput.textContent = "";

    resultOutput.textContent = "";

    setStatus("Ready", "ready");

});

// =========================================
// INITIAL
// =========================================

setStatus("Ready", "ready");