// Window events that let any component open the chat or the command menu
export const OPEN_CHAT_EVENT = 'portfolio:open-chat';
export const OPEN_COMMAND_MENU_EVENT = 'portfolio:open-command-menu';

export const openChat = () => window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
export const openCommandMenu = () => window.dispatchEvent(new Event(OPEN_COMMAND_MENU_EVENT));
