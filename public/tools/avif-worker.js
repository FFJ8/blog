import init from "./avif/avif_enc.js";
import { defaultOptions } from "./avif/meta.js";

const encoder = init({ noInitialRun: true });
self.onmessage = async ({ data: { pixels, quality } }) => {
  try {
    const codec = await encoder;
    const output = codec.encode(
      new Uint8Array(pixels.data.buffer),
      pixels.width,
      pixels.height,
      { ...defaultOptions, quality },
    );
    if (!output?.length) throw new Error("AVIF 编码失败");
    const bytes = output.slice();
    self.postMessage(bytes, [bytes.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
