import '@testing-library/jest-dom'

// jsdom has <dialog> but not its methods. These stand in for the part a unit test can see. The top layer,
// focus containment, Escape and the back gesture are the browser's own: check those in Storybook.
// The tests in scripts/ run in Node, with no DOM to add them to.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
    this.open = false
  }
}
