import { Icon } from "@raycast/api";

/**
 * Search spaces use SF Symbols. Raycast only ships its own icon set, so we map
 * the symbols Search offers to the closest Raycast counterpart.
 */
const SPACE_ICONS: Record<string, Icon> = {
  "person.crop.circle": Icon.PersonCircle,
  "person.crop.rectangle": Icon.PersonLines,
  "person.badge.key": Icon.Key,
  "brain.head.profile": Icon.Stars,
  sparkles: Icon.Stars,
  globe: Icon.Globe,
  briefcase: Icon.Building,
  "building.2": Icon.Building,
  paintpalette: Icon.Brush,
  cart: Icon.Cart,
  folder: Icon.Folder,
  terminal: Icon.Terminal,
  desktopcomputer: Icon.Desktop,
  laptopcomputer: Icon.Desktop,
  house: Icon.House,
  book: Icon.Book,
  graduationcap: Icon.Book,
  heart: Icon.Heart,
  camera: Icon.Camera,
  film: Icon.FilmStrip,
  "music.note": Icon.Music,
  gamecontroller: Icon.GameController,
  leaf: Icon.Leaf,
  airplane: Icon.Airplane,
  "beach.umbrella": Icon.Umbrella,
  dumbbell: Icon.Circle,
  "cup.and.saucer": Icon.Circle,
};

export function spaceIcon(symbol: string | undefined): Icon {
  return (symbol && SPACE_ICONS[symbol]) || Icon.Circle;
}
