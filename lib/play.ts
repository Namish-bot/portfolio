/** Controls on the page write here; the running models read it each frame. */
export const play = {
  prototrust: "good" as "good" | "scratched" | "blurred",
  trustrag: 0, // counts presses of "Retrieve evidence"
  liad: 1, // products learned, 1..4
  crowd: 120, // people on the platform
  crowdInside: 0, // written by the model: people inside the region right now
  landing: "new" as "new" | "bargain" | "returning",
  activity: "walk" as "stand" | "walk" | "run",
  key: "python",
  medal: 0,
  medalHits: 0, // counts selections, to trigger the flip and confetti
};
