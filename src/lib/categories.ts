import type { IconName } from '../types/icons';

export interface CategoryStyle {
    icon: IconName;
    chipClasses: string;
    chartColor: string;
}

const NEUTRAL_CHIP = 'bg-slate-500/10 text-slate-300';

const DEFAULT_STYLE: CategoryStyle = { icon: 'tag', chipClasses: NEUTRAL_CHIP, chartColor: '#b9c0d0' };

const STYLES: Record<string, CategoryStyle> = {
    Vivienda: { icon: 'building', chipClasses: NEUTRAL_CHIP, chartColor: '#ff821c' },
    Supermercado: { icon: 'cart', chipClasses: NEUTRAL_CHIP, chartColor: '#bd4313' },
    Restaurantes: { icon: 'utensils', chipClasses: NEUTRAL_CHIP, chartColor: '#ffb26e' },
    Transporte: { icon: 'bus', chipClasses: NEUTRAL_CHIP, chartColor: '#5f6a83' },
    Suministros: { icon: 'bolt', chipClasses: NEUTRAL_CHIP, chartColor: '#8a94ab' },
    Ocio: { icon: 'film', chipClasses: NEUTRAL_CHIP, chartColor: '#3d4452' },
    Salud: { icon: 'heart', chipClasses: NEUTRAL_CHIP, chartColor: '#b9c0d0' },
    Compras: { icon: 'bag', chipClasses: NEUTRAL_CHIP, chartColor: '#7a2c0c' },
    Nómina: { icon: 'wallet', chipClasses: NEUTRAL_CHIP, chartColor: '#5f6a83' },
    Transferencias: { icon: 'repeat', chipClasses: NEUTRAL_CHIP, chartColor: '#8a94ab' },
    Ahorro: { icon: 'piggy', chipClasses: NEUTRAL_CHIP, chartColor: '#b9c0d0' },
    Intereses: { icon: 'coins', chipClasses: NEUTRAL_CHIP, chartColor: '#b9c0d0' },
};
export function categoryStyle(name: string | null | undefined): CategoryStyle {
    return (name !== null && name !== undefined ? STYLES[name] : undefined) ?? DEFAULT_STYLE;
}
