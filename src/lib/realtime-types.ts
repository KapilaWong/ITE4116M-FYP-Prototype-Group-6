export type TokenDTO = {
  id: string;
  name: string;
  kind: "PC" | "NPC" | "PROP";
  color: string;
  imageUrl: string;
  x: number;
  y: number;
  size: number;
  visible: boolean;
  z: number;
  ownerId: string | null;
  characterId: string | null;
};

export type BoardDTO = {
  id: string;
  name: string;
  imageUrl: string;
  gridSize: number;
  cols: number;
  rows: number;
  offsetX: number;
  offsetY: number;
  gridColor: string;
};

export type MemberDTO = {
  userId: string;
  displayName: string;
  username: string;
  role: "GM" | "PLAYER";
  color: string;
};

export type MessageDTO = {
  id: string;
  userId: string | null;
  authorName: string;
  body: string;
  kind: "CHAT" | "SYSTEM" | "ROLL";
  createdAt: string;
};

export type TurnEntry = { tokenId: string; name: string; initiative: number };

export type TurnDTO = {
  order: TurnEntry[];
  current: number;
  round: number;
  active: boolean;
};

export type DeckDTO = {
  id: string;
  name: string;
  discard: string[];
  cards: { id: string; name: string; suit: string; value: number; zone: string; ownerId: string | null }[];
};

export type RoomStateDTO = {
  room: {
    id: string;
    code: string;
    title: string;
    description: string;
    gameType: "TRPG" | "BOARD";
    status: string;
    privacy: string;
    maxPlayers: number;
    hostId: string;
    systemId: string;
  };
  board: BoardDTO | null;
  tokens: TokenDTO[];
  members: MemberDTO[];
  messages: MessageDTO[];
  turn: TurnDTO;
  decks: DeckDTO[];
  you: { userId: string; role: "GM" | "PLAYER" };
};

export type PresenceEntry = {
  userId: string;
  displayName: string;
  color: string;
  role: "GM" | "PLAYER";
};

export type ClientToServerEvents = {
  "room:join": (payload: { roomId: string }, ack?: (ok: boolean) => void) => void;
  "room:leave": (payload: { roomId: string }) => void;
  "token:move": (payload: { roomId: string; tokenId: string; x: number; y: number }) => void;
  "token:add": (payload: {
    roomId: string;
    name: string;
    kind?: TokenDTO["kind"];
    color?: string;
    x: number;
    y: number;
  }) => void;
  "token:remove": (payload: { roomId: string; tokenId: string }) => void;
  "chat:send": (payload: { roomId: string; body: string }) => void;
  "dice:roll": (payload: {
    roomId: string;
    formula: string;
    label?: string;
    mode?: "normal" | "advantage" | "disadvantage";
  }) => void;
  "turn:advance": (payload: { roomId: string; delta: number }) => void;
  "turn:set": (payload: { roomId: string; order: TurnEntry[]; active?: boolean }) => void;
  "deck:draw": (payload: { roomId: string; deckId: string }) => void;
};

export type ServerToClientEvents = {
  "room:state": (state: RoomStateDTO) => void;
  presence: (entries: PresenceEntry[]) => void;
  "token:moved": (token: { id: string; x: number; y: number }) => void;
  "token:added": (token: TokenDTO) => void;
  "token:removed": (payload: { tokenId: string }) => void;
  "chat:message": (message: MessageDTO) => void;
  "dice:rolled": (payload: {
    id: string;
    formula: string;
    total: number;
    dice: { sides: number; value: number; dropped: boolean }[];
    modifier: number;
    label: string;
    authorName: string;
    createdAt: string;
  }) => void;
  "turn:updated": (turn: TurnDTO) => void;
  "room:updated": (payload: { status?: string; title?: string; maxPlayers?: number }) => void;
  "deck:updated": (deck: DeckDTO) => void;
  toast: (payload: { kind: "info" | "error" | "success"; message: string }) => void;
};
