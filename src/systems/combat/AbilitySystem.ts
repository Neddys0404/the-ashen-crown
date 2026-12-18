export enum AbilityTier {
  AWAKENING = 1,
  SURVIVAL = 2,
  MASTERY = 3,
  SHADOW_AND_EMBER = 4,
  FINAL_AWAKENING = 5
}

export interface Ability {
  id: string;
  name: string;
  description: string;
  tier: AbilityTier;
  shadowCost: number;
  cooldown: number;
  unlocked: boolean;
  keyBinding?: string;
}

export class AbilitySystem {
  private static instance: AbilitySystem;
  private abilities: Map<string, Ability> = new Map();
  private unlockedAbilities: string[] = [];
  private onAbilityUnlock: ((ability: Ability) => void) | null = null;
  
  private constructor() {
    this.initializeAbilities();
  }
  
  public static getInstance(): AbilitySystem {
    if (!AbilitySystem.instance) {
      AbilitySystem.instance = new AbilitySystem();
    }
    return AbilitySystem.instance;
  }
  
  private initializeAbilities(): void {
    // Tier 1 - Awakening
    this.addAbility({
      id: 'shadow_blade',
      name: 'Shadow Blade',
      description: 'Manifest a temporary blade of dark energy.',
      tier: AbilityTier.AWAKENING,
      shadowCost: 15,
      cooldown: 3000,
      unlocked: false,
      keyBinding: 'Q'
    });
    
    this.addAbility({
      id: 'shadow_pulse',
      name: 'Shadow Pulse',
      description: 'Release a short-range magical burst that knocks enemies backward.',
      tier: AbilityTier.AWAKENING,
      shadowCost: 25,
      cooldown: 5000,
      unlocked: false
    });
    
    this.addAbility({
      id: 'unseen_instinct',
      name: 'Unseen Instinct',
      description: 'Temporarily reveal concealed tracks, magical traps, and hidden symbols.',
      tier: AbilityTier.AWAKENING,
      shadowCost: 20,
      cooldown: 10000,
      unlocked: false
    });
    
    // Tier 2 - Survival
    this.addAbility({
      id: 'shadow_dash',
      name: 'Shadow Dash',
      description: 'Dash through enemies and certain magical barriers.',
      tier: AbilityTier.SURVIVAL,
      shadowCost: 30,
      cooldown: 4000,
      unlocked: false
    });
    
    this.addAbility({
      id: 'umbral_throw',
      name: 'Umbral Throw',
      description: 'Launch a ranged blade of shadow.',
      tier: AbilityTier.SURVIVAL,
      shadowCost: 20,
      cooldown: 2500,
      unlocked: false
    });
    
    this.addAbility({
      id: 'binding_tendrils',
      name: 'Binding Tendrils',
      description: 'Temporarily immobilize nearby enemies.',
      tier: AbilityTier.SURVIVAL,
      shadowCost: 35,
      cooldown: 8000,
      unlocked: false
    });
    
    // Tier 3 - Mastery
    this.addAbility({
      id: 'fracture',
      name: 'Fracture',
      description: 'Release a powerful strike capable of breaking weakened stone barriers and magical seals.',
      tier: AbilityTier.MASTERY,
      shadowCost: 40,
      cooldown: 6000,
      unlocked: false
    });
    
    this.addAbility({
      id: 'veil_of_unseen',
      name: 'Veil of the Unseen',
      description: 'Briefly conceal Kael from enemies and magical tracking systems.',
      tier: AbilityTier.MASTERY,
      shadowCost: 45,
      cooldown: 12000,
      unlocked: false
    });
    
    this.addAbility({
      id: 'shadow_step',
      name: 'Shadow Step',
      description: 'Teleport a short distance toward a valid target location.',
      tier: AbilityTier.MASTERY,
      shadowCost: 35,
      cooldown: 5000,
      unlocked: false
    });
    
    // Tier 4 - Shadow and Ember
    this.addAbility({
      id: 'cinder_blade',
      name: 'Cinder Blade',
      description: 'Infuse Kael\'s shadow weapon with ember magic.',
      tier: AbilityTier.SHADOW_AND_EMBER,
      shadowCost: 30,
      cooldown: 4000,
      unlocked: false
    });
    
    this.addAbility({
      id: 'ember_guard',
      name: 'Ember Guard',
      description: 'Create a protective barrier that absorbs incoming damage.',
      tier: AbilityTier.SHADOW_AND_EMBER,
      shadowCost: 40,
      cooldown: 10000,
      unlocked: false
    });
    
    this.addAbility({
      id: 'twin_eclipse',
      name: 'Twin Eclipse',
      description: 'Perform a combined attack with Lyssara.',
      tier: AbilityTier.SHADOW_AND_EMBER,
      shadowCost: 50,
      cooldown: 15000,
      unlocked: false
    });
    
    // Tier 5 - Final Awakening
    this.addAbility({
      id: 'end_of_spiral',
      name: 'End of the Spiral',
      description: 'Sever the magical connection between the Hollow Altar and the royal crown.',
      tier: AbilityTier.FINAL_AWAKENING,
      shadowCost: 100,
      cooldown: 0,
      unlocked: false
    });
  }
  
  private addAbility(ability: Ability): void {
    this.abilities.set(ability.id, ability);
  }
  
  public unlockAbility(abilityId: string): boolean {
    const ability = this.abilities.get(abilityId);
    if (!ability || ability.unlocked) return false;
    
    ability.unlocked = true;
    this.unlockedAbilities.push(abilityId);
    
    if (this.onAbilityUnlock) {
      this.onAbilityUnlock(ability);
    }
    
    return true;
  }
  
  public useAbility(abilityId: string): boolean {
    const ability = this.abilities.get(abilityId);
    if (!ability || !ability.unlocked) return false;
    
    // Check cooldown (would be tracked by game systems)
    // Check shadow cost (would be checked by player)
    
    return true;
  }
  
  public getAbility(abilityId: string): Ability | null {
    return this.abilities.get(abilityId) || null;
  }
  
  public getUnlockedAbilities(): Ability[] {
    return this.unlockedAbilities.map(id => this.abilities.get(id)!).filter(a => a);
  }
  
  public getAllAbilities(): Ability[] {
    return Array.from(this.abilities.values());
  }
  
  public setAbilityUnlockCallback(callback: (ability: Ability) => void): void {
    this.onAbilityUnlock = callback;
  }
  
  public save(): any {
    return {
      unlockedAbilities: this.unlockedAbilities
    };
  }
  
  public load(data: any): void {
    if (data.unlockedAbilities) {
      this.unlockedAbilities = data.unlockedAbilities;
      this.unlockedAbilities.forEach(id => {
        const ability = this.abilities.get(id);
        if (ability) ability.unlocked = true;
      });
    }
  }
}
