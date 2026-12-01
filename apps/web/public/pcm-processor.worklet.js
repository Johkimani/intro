class Pcm16DownsampleProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetRate = 16000;
    this.chunkSamples = 1600; // 100ms at 16kHz
    this.buffer = new Int16Array(this.chunkSamples);
    this.writeOffset = 0;
    this.fractionalIndex = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || input[0].length === 0) {
      return true;
    }

    const channel = input[0];
    const ratio = sampleRate / this.targetRate;

    let sumSquares = 0;
    for (let i = 0; i < channel.length; i += 1) {
      sumSquares += channel[i] * channel[i];
    }
    const rms = Math.sqrt(sumSquares / channel.length);

    while (this.fractionalIndex < channel.length) {
      const idx = Math.floor(this.fractionalIndex);
      const nextIdx = Math.min(idx + 1, channel.length - 1);
      const frac = this.fractionalIndex - idx;
      const sample = channel[idx] * (1 - frac) + channel[nextIdx] * frac;
      const clamped = Math.max(-1, Math.min(1, sample));
      this.buffer[this.writeOffset] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
      this.writeOffset += 1;

      if (this.writeOffset >= this.chunkSamples) {
        const out = this.buffer.slice(0);
        this.port.postMessage(
          { type: 'audio', pcmBuffer: out.buffer, rms },
          [out.buffer]
        );
        this.writeOffset = 0;
      }

      this.fractionalIndex += ratio;
    }

    this.fractionalIndex -= channel.length;
    return true;
  }
}

registerProcessor('pcm16-downsample-processor', Pcm16DownsampleProcessor);
