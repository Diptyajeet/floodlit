/**
 * Changes the address in the browser without moving to another page.
 * It hands Next.js its own history entry back, so the router leaves the change alone. Given `null`, the router re-renders
 * the page after each change, and a key pressed in that moment was lost. Nothing here reads the address through the router.
 */
export const setAddress = (url: string) => history.replaceState(history.state, '', url);
