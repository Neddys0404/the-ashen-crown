# The Ashen Crown - Testing Guide

## Quick Test Checklist

Use this guide to verify all bug fixes are working correctly.

## Setup

```bash
cd the-ashen-crown
npm install
npm run dev
```

Game should open at `http://localhost:3000`

## Test 1: Player Death System ✅

### Steps:
1. Start a new game
2. Find an enemy (red rectangle)
3. Let the enemy attack you repeatedly until health reaches 0
4. Observe what happens

### Expected Results:
- ✅ "YOU DIED" text appears on screen
- ✅ Player stops moving
- ✅ "Press R to restart or ESC for menu" text appears
- ✅ Pressing R restarts the game
- ✅ Pressing ESC returns to main menu

### If Not Working:
- Check browser console for errors
- Verify health is actually reaching 0
- Check that `player-death` event is being emitted

---

## Test 2: Dodge Direction ✅

### Steps:
1. Start a new game
2. Move the player in different directions:
   - Right (D or Right Arrow)
   - Left (A or Left Arrow)
   - Up (W or Up Arrow)
   - Down (S or Down Arrow)
   - Diagonals ( combinations)
3. While moving in each direction, press SPACE
4. Observe dodge direction

### Expected Results:
- ✅ Dodging while moving right → dodges right
- ✅ Dodging while moving left → dodges left
- ✅ Dodging while moving up → dodges up
- ✅ Dodging while moving down → dodges down
- ✅ Dodging while moving diagonally → dodges diagonally
- ✅ Dodging while standing still → dodges in last movement direction

### If Not Working:
- Check that you're actually moving before dodging
- Verify stamina is above 20 (dodge costs 20 stamina)
- Check browser console for errors

---

## Test 3: NPC Interaction ✅

### Steps:
1. Start a new game
2. Find the NPC (green rectangle) - should be at position (200, 200)
3. Walk near the NPC (within 60 pixels)
4. Observe the interaction prompt
5. Press E key
6. Observe the dialogue

### Expected Results:
- ✅ "Press E to talk" prompt appears when near NPC
- ✅ Prompt disappears when walking away
- ✅ Pressing E opens dialogue box
- ✅ Dialogue shows: "Welcome to the Turnip Fields..."
- ✅ Clicking or pressing E advances/closes dialogue

### If Not Working:
- Make sure you're close enough (within 60 pixels)
- Check that the NPC is interactive
- Verify dialogue data exists
- Check browser console for errors

---

## Test 4: Basic Movement ✅

### Steps:
1. Start a new game
2. Test all movement controls:
   - WASD keys
   - Arrow keys
   - Diagonal movement (e.g., W+D)
3. Test sprinting (hold Shift while moving)
4. Test stopping

### Expected Results:
- ✅ Player moves in all 8 directions
- ✅ Diagonal movement is normalized (not faster)
- ✅ Sprinting works and consumes stamina
- ✅ Stamina regenerates when not sprinting
- ✅ Player stops when keys are released

---

## Test 5: Combat System ✅

### Steps:
1. Start a new game
2. Find an enemy
3. Press J key or click mouse to attack
4. Observe attack animation and damage

### Expected Results:
- ✅ Attack animation plays
- ✅ Enemy takes damage when in range
- ✅ Enemy health decreases
- ✅ Enemy dies after enough damage
- ✅ Attack has cooldown (can't spam)

---

## Test 6: UI Elements ✅

### Steps:
1. Start a new game
2. Observe the HUD elements:
   - Health bar (red)
   - Stamina bar (yellow)
   - Shadow bar (purple)
   - Quest text (top right)

### Expected Results:
- ✅ All bars are visible
- ✅ Bars update as values change
- ✅ Quest text shows current quest
- ✅ UI doesn't interfere with gameplay

---

## Test 7: Menu System ✅

### Steps:
1. From main menu, click "New Game"
2. During gameplay, test menus:
   - Press I (inventory)
   - Press Tab (quest journal)
   - Press Esc (pause)

### Expected Results:
- ✅ Menus open and close properly
- ✅ Game pauses when menu is open
- ✅ Can resume game after closing menu

---

## Test 8: Save/Load System ✅

### Steps:
1. Start a new game
2. Play for a bit (move around, fight enemies)
3. Note your position and health
4. Refresh the browser page
5. Click "Continue" or "Load Game"

### Expected Results:
- ✅ Game state is preserved
- ✅ Player position is restored
- ✅ Health and resources are restored
- ✅ Quest progress is maintained

---

## Comprehensive Test Sequence

Run through this sequence to test everything:

1. **Start Game** → Main menu appears
2. **New Game** → Game scene loads
3. **Move Around** → All directions work
4. **Sprint** → Stamina decreases and regenerates
5. **Find NPC** → Prompt appears
6. **Talk to NPC** → Dialogue works
7. **Find Enemy** → Enemy AI works
8. **Fight Enemy** → Combat works
9. **Take Damage** → Health decreases
10. **Die** → Game over screen appears
11. **Restart** → Game restarts
12. **Dodge** → Works in all directions
13. **Save Game** → State is saved
14. **Reload** → State is restored

---

## Browser Console Checks

Open browser DevTools (F12) and check:

### Should See:
- ✅ No red errors
- ✅ Game initializes properly
- ✅ All assets load
- ✅ No TypeScript compilation errors

### Common Errors to Watch For:
- `Cannot read property 'x' of undefined` → Object reference issue
- `Phaser is not defined` → Phaser not loaded
- `Cannot find module` → Import path issue

---

## Performance Checks

### Frame Rate:
1. Open DevTools → Performance tab
2. Record for 10 seconds
3. Check FPS (should be 60)

### Memory:
1. Open DevTools → Memory tab
2. Take heap snapshot
3. Play for 1 minute
4. Take another snapshot
5. Check for memory leaks

---

## Mobile Testing (Optional)

If testing on mobile:

1. Open game on mobile browser
2. Test touch controls
3. Verify UI scales properly
4. Check performance

---

## Bug Report Template

If you find a bug, use this template:

```
**Bug Title**: [Short description]

**Steps to Reproduce**:
1. [Step 1]
2. [Step 2]
3. [Step 3]

**Expected Behavior**: [What should happen]

**Actual Behavior**: [What actually happens]

**Environment**:
- Browser: [Chrome/Firefox/Safari/etc.]
- OS: [Windows/Mac/Linux]
- Game Version: [Version number]

**Console Errors**: [Any errors from browser console]

**Screenshots**: [If applicable]
```

---

## Success Criteria

All tests should pass before moving to Phase 1:

- ✅ Player death works correctly
- ✅ Dodge works in all directions
- ✅ NPC interaction works
- ✅ No console errors
- ✅ Smooth performance (60 FPS)
- ✅ All basic systems functional

---

## Quick Verification Script

Run this in browser console to check basic functionality:

```javascript
// Check if game is loaded
console.log('Game loaded:', !!window.game);

// Check if Phaser is available
console.log('Phaser available:', typeof Phaser !== 'undefined');

// Check scene count
if (window.game) {
  console.log('Scenes:', window.game.scene.getScenes(true).length);
}
```

---

## Support

If you encounter issues:

1. Check browser console for errors
2. Verify all dependencies are installed
3. Try clearing browser cache
4. Restart development server
5. Check BUG_FIXES.md for known issues

---

**Testing Guide**  
*Version 1.0.1*  
*The Ashen Crown*
