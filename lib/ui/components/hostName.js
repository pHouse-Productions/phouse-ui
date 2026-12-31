"use client";
// RFC 3492, with the numbers it sets for host names.
const base = 36;
const tMin = 1;
const tMax = 26;
const toDigit = (value) => String.fromCharCode(value < 26 ? value + 97 : value + 22);
const adapt = (delta, count, isFirst) => {
    let rest = Math.floor(delta / (isFirst ? 700 : 2));
    rest += Math.floor(rest / count);
    let k = 0;
    for (; rest > ((base - tMin) * tMax) / 2; k += base)
        rest = Math.floor(rest / (base - tMin));
    return k + Math.floor(((base - tMin + 1) * rest) / (rest + 38));
};
/** One part of a host name in Punycode, without the `xn--` in front. */
const encodeLabel = (label) => {
    const codes = [...label].map((char) => char.codePointAt(0) ?? 0);
    const plain = codes.filter((code) => code < 128);
    let output = String.fromCharCode(...plain) + (plain.length > 0 ? "-" : "");
    let handled = plain.length;
    let current = 128;
    let delta = 0;
    let bias = 72;
    while (handled < codes.length) {
        const next = codes.reduce((least, code) => (code >= current && code < least ? code : least), Infinity);
        delta += (next - current) * (handled + 1);
        current = next;
        for (const code of codes) {
            if (code < current)
                delta++;
            if (code !== current)
                continue;
            let rest = delta;
            for (let k = base;; k += base) {
                const threshold = Math.min(tMax, Math.max(tMin, k - bias));
                if (rest < threshold)
                    break;
                const span = base - threshold;
                output += toDigit(threshold + ((rest - threshold) % span));
                rest = Math.floor((rest - threshold) / span);
            }
            output += toDigit(rest);
            bias = adapt(delta, handled + 1, handled === plain.length);
            delta = 0;
            handled++;
        }
        delta++;
        current++;
    }
    return output;
};
/** Characters a browser leaves out of a host name, such as a soft hyphen. */
const ignored = /[\u00ad\u034f\u180b-\u180d\u200b\u2060\u2064\ufe00-\ufe0f\ufeff]/g;
/**
 * A host name the way a browser writes it. Letters from other alphabets become codes, so
 * a Cyrillic look-alike of `apple.com` shows as `xn--pple-43d.com`. For phones, whose
 * `URL` may not do this. Wide forms, such as a full-width dot, become plain ones.
 */
export const toAsciiHost = (host) => 
// One by one, because a Greek word ends in another small letter than a browser uses.
[...host.replace(ignored, "").normalize("NFKC")]
    .map((char) => char.toLowerCase())
    .join("")
    .normalize("NFC")
    .replace(/\u3002/g, ".")
    .split(".")
    .map((label) => /[^\u0000-\u007f]/.test(label) ? `xn--${encodeLabel(label)}` : label)
    .join(".");
