"""Generate small local feedback sounds for spelling practice.

The files are tiny mono WAVs so they can live in the main package without
noticing.  Run after changing the melody:
``python scripts/build_sound_effects.py``.
"""
from __future__ import annotations

import math
import struct
import wave
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "miniprogram/assets/audio"
RATE = 22050


def tone(freq: float, seconds: float, volume: float) -> list[float]:
    frames = int(RATE * seconds)
    fade = max(1, int(RATE * 0.008))
    values = []
    for index in range(frames):
        envelope = 1.0
        if index < fade:
            envelope = index / fade
        elif index > frames - fade:
            envelope = max(0.0, (frames - index) / fade)
        values.append(math.sin(2 * math.pi * freq * index / RATE) * volume * envelope)
    return values


def write(name: str, notes: list[tuple[float, float, float]]) -> None:
    samples: list[float] = []
    for freq, seconds, volume in notes:
        samples.extend(tone(freq, seconds, volume))
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / name
    with wave.open(str(path), "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes(b"".join(
            struct.pack("<h", int(max(-1.0, min(1.0, value)) * 32767)) for value in samples
        ))
    print(name, path.stat().st_size, "bytes")


def main() -> None:
    write("correct.wav", [
        (1046.50, 0.07, 0.28),
        (1318.51, 0.12, 0.24),
    ])
    write("wrong.wav", [
        (392.00, 0.09, 0.22),
        (261.63, 0.15, 0.20),
    ])


if __name__ == "__main__":
    main()
