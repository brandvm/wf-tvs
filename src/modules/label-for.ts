// Label for: Webflow publishes some labels with an empty for attribute. A
// label with a for that matches nothing ignores clicks, even when its field
// is inside it: the landing forms' "Yes, we're clients" / "New here" chips
// and the "N/A" checkboxes. Without the attribute, the label works for the
// field it holds.
export function initLabelFor() {
  document.querySelectorAll<HTMLLabelElement>('label[for=""]').forEach((label) => {
    if (label.querySelector('input, select, textarea')) label.removeAttribute('for');
  });
}
