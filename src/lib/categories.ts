import type { IconName } from '../types/icons';

export interface CategoryStyle {
    icon: IconName;
    /** Tailwind classes for the icon chip (background + text). */
    chip: string;
    /** Hex color used in charts: oranges and greys from the BKT palette. */
    color: string;
}

/** Same quiet chip for every category: the icon tells them apart, colour is reserved for the orange accent. */
const NEUTRAL_CHIP = 'bg-slate-500/10 text-slate-300';

const DEFAULT_STYLE: CategoryStyle = { icon: 'tag', chip: NEUTRAL_CHIP, color: '#b9c0d0' };

const STYLES: Record<string, CategoryStyle> = {
    Vivienda: { icon: 'building', chip: NEUTRAL_CHIP, color: '#ff821c' },
    Supermercado: { icon: 'cart', chip: NEUTRAL_CHIP, color: '#bd4313' },
    Restaurantes: { icon: 'utensils', chip: NEUTRAL_CHIP, color: '#ffb26e' },
    Transporte: { icon: 'bus', chip: NEUTRAL_CHIP, color: '#5f6a83' },
    Suministros: { icon: 'bolt', chip: NEUTRAL_CHIP, color: '#8a94ab' },
    Ocio: { icon: 'film', chip: NEUTRAL_CHIP, color: '#3d4452' },
    Salud: { icon: 'heart', chip: NEUTRAL_CHIP, color: '#b9c0d0' },
    Compras: { icon: 'bag', chip: NEUTRAL_CHIP, color: '#7a2c0c' },
    Nómina: { icon: 'wallet', chip: NEUTRAL_CHIP, color: '#5f6a83' },
    Transferencias: { icon: 'repeat', chip: NEUTRAL_CHIP, color: '#8a94ab' },
    Ahorro: { icon: 'piggy', chip: NEUTRAL_CHIP, color: '#b9c0d0' },
    Intereses: { icon: 'coins', chip: NEUTRAL_CHIP, color: '#b9c0d0' },
};

/** Visual style (icon, chip classes, chart color) of a category name. */
export function categoryStyle(name: string | null | undefined): CategoryStyle {
    return (name !== null && name !== undefined ? STYLES[name] : undefined) ?? DEFAULT_STYLE;
}
