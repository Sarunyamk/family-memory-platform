import { BOARD_THEME_OPTIONS, type BoardThemeOption } from "../constants/boards-content";
import type { BoardTheme } from "../types";

const THEME_OPTIONS_BY_ID = new Map<BoardTheme, BoardThemeOption>(
  BOARD_THEME_OPTIONS.map((option) => [option.id, option]),
);

export function resolveBoardThemeOption(theme: BoardTheme): BoardThemeOption {
  return THEME_OPTIONS_BY_ID.get(theme) ?? BOARD_THEME_OPTIONS[0];
}
