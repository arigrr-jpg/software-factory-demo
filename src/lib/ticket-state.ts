// Shared by the board page and its client script: no Node APIs here.

// A ticket starts without a label: running the explorer agent is what
// `agent:explore` does on GitHub.
export const TICKET_LABELS = ['agent:in-progress', 'needs-a-human', 'agent:blocked', 'agent:implement', 'agent:review'] as const;
export type TicketLabel = (typeof TICKET_LABELS)[number];

export const BOARD_COLUMNS = [
    { id: 'sin-explorar', label: 'Sin explorar' },
    { id: 'necesita-persona', label: 'Necesita persona' },
    { id: 'bloqueado', label: 'Bloqueado' },
    { id: 'listo', label: 'Listo para implementar' },
    { id: 'en-curso', label: 'En curso' },
    { id: 'en-revision', label: 'En revisión' },
    { id: 'hecho', label: 'Hecho' },
] as const;
export type BoardColumn = (typeof BOARD_COLUMNS)[number]['id'];

const COLUMN_BY_LABEL: Record<TicketLabel, BoardColumn> = {
    'agent:in-progress': 'en-curso',
    'needs-a-human': 'necesita-persona',
    'agent:blocked': 'bloqueado',
    'agent:implement': 'listo',
    'agent:review': 'en-revision',
};

export interface TicketState {
    id: string;
    etiqueta?: TicketLabel;
    cerrado: boolean;
    duplicado_de?: string;
    exploracion?: string;
}

export const BOARD_STORAGE_KEY = 'bkt-tablero';
export const BOARD_HASH_PREFIX = '#estado=';

export function ticketColumn(state: Pick<TicketState, 'etiqueta' | 'cerrado'>): BoardColumn {
    if (state.cerrado) return 'hecho';
    return state.etiqueta ? COLUMN_BY_LABEL[state.etiqueta] : 'sin-explorar';
}

function isTicketLabel(value: unknown): value is TicketLabel {
    return typeof value === 'string' && (TICKET_LABELS as readonly string[]).includes(value);
}

function toTicketState(value: unknown): TicketState | undefined {
    if (typeof value !== 'object' || value === null) return undefined;
    const raw = value as Record<string, unknown>;
    if (typeof raw.id !== 'string') return undefined;
    if (raw.etiqueta !== undefined && !isTicketLabel(raw.etiqueta)) return undefined;
    const state: TicketState = { id: raw.id, cerrado: raw.cerrado === true };
    if (raw.etiqueta !== undefined) state.etiqueta = raw.etiqueta;
    if (typeof raw.duplicado_de === 'string') state.duplicado_de = raw.duplicado_de;
    if (typeof raw.exploracion === 'string') state.exploracion = raw.exploracion;
    return state;
}

/** Parses untrusted JSON (localStorage or a link) into ticket states, dropping anything malformed. */
export function parseBoardState(json: string): TicketState[] {
    let data: unknown;
    try {
        data = JSON.parse(json);
    } catch {
        return [];
    }
    if (!Array.isArray(data)) return [];
    return data.map(toTicketState).filter((state): state is TicketState => state !== undefined);
}

function toBase64Url(bytes: Uint8Array): string {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
    const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function encodeBoardState(states: TicketState[]): string {
    return toBase64Url(new TextEncoder().encode(JSON.stringify(states)));
}

export function decodeBoardState(encoded: string): TicketState[] {
    try {
        return parseBoardState(new TextDecoder().decode(fromBase64Url(encoded)));
    } catch {
        return [];
    }
}
