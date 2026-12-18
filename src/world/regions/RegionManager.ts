import Phaser from 'phaser';

export interface RegionDef {
  id: string;
  name: string;
  bounds: Phaser.Geom.Rectangle;
  /** Camera tint applied while inside this region (0xffffff = none). */
  tint: number;
}

/**
 * Simple rectangular region system over the single world map.
 * Tracks which region the player is standing in and fires onEnter
 * callbacks when the region changes.
 */
export class RegionManager {
  private regions: RegionDef[];
  private current: RegionDef | null = null;

  constructor(mapWidth: number, mapHeight: number) {
    this.regions = [
      {
        id: 'turnip_fields',
        name: 'Turnip Fields',
        bounds: new Phaser.Geom.Rectangle(0, 0, 1120, mapHeight),
        tint: 0xffffff
      },
      {
        id: 'blackthorn_woods',
        name: 'Blackthorn Woods',
        bounds: new Phaser.Geom.Rectangle(1120, 0, mapWidth - 1120, mapHeight),
        tint: 0xd9d9e2
      }
    ];
  }

  /** Call every frame. Returns the region name the player is in. */
  update(
    playerX: number,
    playerY: number,
    onEnter: (region: RegionDef, previous: RegionDef | null) => void
  ): RegionDef {
    let found: RegionDef | null = null;
    for (const r of this.regions) {
      if (r.bounds.contains(playerX, playerY)) { found = r; break; }
    }
    if (!found) found = this.regions[0];

    if (!this.current || this.current.id !== found.id) {
      const prev = this.current;
      this.current = found;
      onEnter(found, prev);
    }
    return this.current;
  }

  getCurrent(): RegionDef | null {
    return this.current;
  }

  getRegions(): RegionDef[] {
    return this.regions;
  }
}
