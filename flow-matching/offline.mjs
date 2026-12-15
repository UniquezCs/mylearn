import { readFileSync as read, writeFileSync as write } from "node:fs";
const shell = read("player.html", "utf8"),
  lengths = JSON.parse(read("lengths.json")),
  text = JSON.parse(read("narration.json"));
const source = read("src/art.js", "utf8").replaceAll(
  "export function",
  "function",
);
const html = shell
  .replace("/*ART*/", () => source)
  .replace(
    "/*DATA*/",
    () =>
      "const lengths=" +
      JSON.stringify(lengths) +
      ",voice=" +
      JSON.stringify(text) +
      ";",
  )
  .replace("@MP3", read("public/voice.mp3").toString("base64"));
write("Flow-Matching.html", html);
