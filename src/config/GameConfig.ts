export const GameConfig = {
  WIDTH: 1280,
  HEIGHT: 720,
  TILE_SIZE: 32,
  PLAYER_SPEED: 150,
  SPRINT_MULTIPLIER: 1.5,
  // 1.5 keeps 32px tiles crisp at 48px on screen and shows more of the world
  ZOOM_LEVEL: 1.5,
  SAVE_KEY: 'ashen-crown-save',
  VERSION: '1.0.0'
};

export enum GameState {
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  INVENTORY = 'inventory',
  DIALOGUE = 'dialogue',
  CUTSCENE = 'cutscene'
}

export enum Chapter {
  ONE = 1,
  TWO = 2,
  THREE = 3,
  FOUR = 4,
  FIVE = 5
}

export enum Region {
  TURNIP_FIELDS = 'turnip_fields',
  ELDORIA_OUTSKIRTS = 'eldoria_outskirts',
  BLACKTHORN_WOODS = 'blackthorn_woods',
  SPARKSPROCKET = 'sparksprocket',
  WHISPERING_GLADE = 'whispering_glade',
  DEEP_ELF_COLONIES = 'deep_elf_colonies',
  SHATTERED_PEAKS = 'shattered_peaks',
  FALLEN_ELVEN_EMPIRE = 'fallen_elven_empire',
  SUNSPIRE_CITY = 'sunspire_city',
  SUNSPIRE_PALACE = 'sunspire_palace',
  HOLLOW_ALTAR = 'hollow_altar'
}
