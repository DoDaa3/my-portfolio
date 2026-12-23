// Window events that let any component open the chat or the command menu
export const OPEN_CHAT_EVENT = 'portfolio:open-chat';
export const OPEN_COMMAND_MENU_EVENT = 'portfolio:open-command-menu';

export const openChat = () => window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
export const openCommandMenu = () => window.dispatchEvent(new Event(OPEN_COMMAND_MENU_EVENT));

/** Starts a click wave in whichever character field is under this viewport point */
export const WAVE_EVENT = 'portfolio:wave';
export type WaveDetail = { x: number; y: number };
export const startWave = (x: number, y: number) =>
  window.dispatchEvent(new CustomEvent<WaveDetail>(WAVE_EVENT, { detail: { x, y } }));
