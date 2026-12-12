// Runs in the audio thread while a voice note records: the microphone at 16 kHz, mono, 16-bit,
// which is what a phone's own speech recognizer reads. Each sample is the mean of the input
// samples it replaces, so the voice survives the step down without aliasing into noise.
class PCM extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.ratio = sampleRate / ((options.processorOptions && options.processorOptions.rate) || 16000);
    this.buf = new Int16Array(8192); this.n = 0; this.pos = 0; this.sum = 0; this.count = 0;
    this.port.onmessage = e => { if (e.data === "flush") { this.send(); this.port.postMessage("done"); } };
  }
  send() {
    if (this.n) this.port.postMessage(this.buf.slice(0, this.n));
    this.n = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      this.sum += ch[i]; this.count++; this.pos++;
      if (this.pos >= this.ratio) {
        this.pos -= this.ratio;
        const v = this.sum / this.count;
        this.sum = 0; this.count = 0;
        this.buf[this.n++] = Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
        if (this.n === this.buf.length) this.send();
      }
    }
    return true;
  }
}
registerProcessor("pcm", PCM);
