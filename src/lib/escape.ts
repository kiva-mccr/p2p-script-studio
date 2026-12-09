// Text made safe to put in HTML or XML (SE-3), one of each (CR-8 part 4): & < > and " become entities, so script
// words can never become markup or end an attribute.
export const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
