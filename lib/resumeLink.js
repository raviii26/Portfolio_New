export const RESUME_URL =
  "https://drive.google.com/file/d/1cTekuSStSFBuQPPf6xtd1llkzaXbyguU/view?usp=sharing";

let lastResumeOpenAt = 0;

/**
 * Prevents accidental double-clicks or rapid taps from opening
 * multiple identical resume tabs.
 */
export function handleResumeLinkClick(event) {
  event.stopPropagation();
  const now = Date.now();
  if (now - lastResumeOpenAt < 1500) {
    event.preventDefault();
    return;
  }
  lastResumeOpenAt = now;
}
