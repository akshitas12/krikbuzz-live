// Lets other code ask how many fans are watching a match
let counter = () => 0;

export const setViewerCounter = (fn) => { counter = fn; };
export const viewerCount = (matchId) => counter(matchId);