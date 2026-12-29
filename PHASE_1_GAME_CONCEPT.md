# Phase 1: Greenhouse Simulation Game Concept

## 1. Game Overview

**Greenhouse** is a relaxed time-management simulation about growing, caring for, and harvesting crops in a greenhouse.

The player manages a limited greenhouse space, water, soil health, and time. Each level begins with a small set of empty plots and a crop goal. The player prepares the soil, plants seeds, waters crops, waits for growth, and harvests mature plants.

The game combines light planning with hands-on resource management. Good timing earns higher scores, while poor timing can waste water or allow crops to wilt.

## 2. Main Gameplay Objectives

The player's primary objective is to complete a level by growing and harvesting the required crops before the time limit expires.

Each level includes these objectives:

- Plant the required number of each crop.
- Maintain adequate soil moisture.
- Harvest crops at full maturity.
- Finish with enough points or harvest value to meet the level target.
- Use water and fertilizer efficiently to earn a better rating.

The core player loop is:

1. Select a seed or tool.
2. Prepare a planting plot.
3. Plant the seed.
4. Monitor plant growth and soil moisture.
5. Water or fertilize when needed.
6. Harvest mature plants.
7. Review the level result and earned rewards.

## 3. Playable Levels

### Level 1: First Harvest

**Theme:** Learning the greenhouse basics

**Description:**  
The player has one small greenhouse zone with six planting plots and an unlimited supply of basic seeds.

**Setup:**

- 6 planting plots
- Lettuce seeds
- 3-minute level timer
- Moderate starting water supply
- Basic soil health

**Goals:**

- Harvest 6 lettuce
- Reach 300 points
- Keep at least 4 plants alive

**Unlocked after completion:**

- Tomatoes
- Fertilizer
- Greenhouse quality rating

**Learning focus:**

- Plot selection
- Planting
- Watering
- Growth timing
- Harvesting

### Level 2: Balanced Growth

**Theme:** Managing mixed crops

**Description:**  
The greenhouse expands to nine plots, allowing the player to grow lettuce and tomatoes at the same time. Crops have different growth times and resource needs.

**Setup:**

- 9 planting plots
- Lettuce and tomato seeds
- 4-minute level timer
- Limited water supply
- Limited fertilizer supply
- Basic soil health

**Goals:**

- Harvest 5 lettuce
- Harvest 3 tomatoes
- Reach 750 points
- Use no more than 12 water units

**Unlocked after completion:**

- Expanded greenhouse
- Crop combinations
- Additional challenges

**Learning focus:**

- Crop sequencing
- Resource management
- Soil maintenance
- Long-term planning

## 4. Crop Rules

### Lettuce

- Growth time: 45 seconds
- Water requirement: 1 unit
- Harvest value: 30 points
- Visual state: Seed, sprout, mature

### Tomato

- Growth time: 90 seconds
- Water requirement: 2 units
- Harvest value: 75 points
- Visual state: Seed, sprout, flowering, mature

Crops should remain in their mature state long enough for the player to react. If left too long, they begin to wilt and lose harvest value.

## 5. Game Controls

### Desktop Controls

- **Left Mouse / Point:** Select plots, tools, seeds, and menu buttons
- **Left Mouse / Select:** Plant, water, fertilize, or harvest
- **1:** Select seed or planting tool
- **2:** Select watering tool
- **3:** Select fertilizer tool
- **H:** Harvest selected mature crop
- **Esc / P:** Pause or resume the level

### Touch Controls

- **Tap:** Select a plot or UI button
- **Tap + Hold:** Preview a crop or plant action
- **Drag:** Move between nearby plots
- **Pause Button:** Pause or resume the level

The interface should use clear icons and tool labels so the player does not need to memorize controls.

## 6. Resource and Gameplay Rules

- Each empty plot can contain one plant.
- Seeds must be selected before planting.
- Water consumption is recorded only when water is applied to a dry or thirsty plant.
- Lettuce requires 1 water unit, and tomatoes require 2 water units.
- A plant grows only while it is watered and soil health is above zero.
- Dry plants grow more slowly.
- Wilted plants cannot be restored and must be removed.
- Removing a wilted plant costs no points but leaves the plot empty.
- Harvesting an immature plant produces no harvest and may remove the plant.
- Mature crops remain harvestable for a short grace period before beginning to wilt.
- Fertilizer improves soil health and can increase growth speed.
- The level ends immediately when every objective is completed.
- If the timer reaches zero before all required goals are completed, the level fails.

## 7. Scoring and Rating

| Result | Points |
|---|---:|
| Lettuce harvested | 30 |
| Tomato harvested | 75 |
| Crop harvested at ideal maturity | 20 bonus |
| Water saved | 10 per remaining unit |
| Soil health remaining | 5 per health unit |
| Wilted plant | -25 |
| Harvesting an immature plant | -10 |

Each level can award:

- **1 star:** Complete all required harvest goals
- **2 stars:** Complete all goals with 70% or more of the target score
- **3 stars:** Complete all goals with 90% or more of the target score and no wilted plants

## 8. User Interface Requirements

The Phase 1 interface should contain:

- A greenhouse plot grid
- Crop and tool selection panel
- Water and fertilizer counters
- Level timer
- Required-harvest checklist
- Current score
- Plant status indicators
- Pause menu
- Level success and failure screens

Plant status should be communicated through both color and visual growth stages so the game remains understandable to players with limited color vision.

## 9. Phase 1 Scope

### Included

- Two playable levels
- Lettuce and tomato crops
- Planting, watering, fertilizing, and harvesting
- Timer and scoring
- Level objectives
- Win and loss states
- Pause and replay options
- Keyboard and mouse controls
- Touch-friendly UI layout

### Deferred to Later Phases

- Selling crops
- Customer orders
- Greenhouse upgrades
- Weather and seasons
- Pests and diseases
- Multiple greenhouse rooms
- Saves and progression
- Sound and advanced visual effects

## 10. Phase 1 Success Criteria

Phase 1 is complete when a player can:

1. Start Level 1.
2. Plant and harvest all required lettuce.
3. Finish with the required score.
4. Complete Level 2 using mixed crops.
5. Understand and manage crop growth, water, soil, timer, and scoring.
6. Win or lose based on clearly communicated game rules.
7. Pause and replay either level.
