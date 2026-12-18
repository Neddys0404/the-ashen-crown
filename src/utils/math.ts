export class MathUtils {
  public static distance(x1: number, y1: number, x2: number, y2: number): number {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  }
  
  public static normalize(x: number, y: number): { x: number; y: number } {
    const magnitude = Math.sqrt(x * x + y * y);
    if (magnitude === 0) return { x: 0, y: 0 };
    return { x: x / magnitude, y: y / magnitude };
  }
  
  public static lerp(start: number, end: number, t: number): number {
    return start + (end - start) * t;
  }
  
  public static clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }
  
  public static randomRange(min: number, max: number): number {
    return Math.random() * (max - min) + min;
  }
  
  public static randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}
