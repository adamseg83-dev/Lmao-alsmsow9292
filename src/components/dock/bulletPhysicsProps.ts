import { BulletMMDPhysicsConfig, BulletMMDPresetId, TapJiggleZone } from '../../types';

export interface BulletPropertyDef {
  key: Exclude<keyof BulletMMDPhysicsConfig, 'enabled' | 'presetId' | 'parts'>;
  label: string;
  description: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  rose?: boolean;
  testZone?: TapJiggleZone;
}

export interface BulletPropertyGroup {
  id: string;
  title: string;
  subtitle: string;
  items: BulletPropertyDef[];
}

export const BULLET_PRESET_ORDER: BulletMMDPresetId[] = [
  'pc_mmd_default',
  'anime_silk_skirt',
  'low_lag_mobile',
  'soft_boob_ass',
  'zero_gravity_float',
];

// All 22 Adjustable Properties for PC MMD Actual Bullet Physics + Anti-Clipping + Blender Soft-Body
export const BULLET_VERTICAL_GROUPS: BulletPropertyGroup[] = [
  {
    id: 'world',
    title: '01. Bullet World & XPBD Solver',
    subtitle: 'PC MMD discreteStepSimulation gravity, substeps & 6DOF solver passes',
    items: [
      {
        key: 'gravity',
        label: '01. World Gravity (m/s²)',
        description: 'Downward pull on hair, skirts, tails & physics chains (-9.8 = real Earth gravity).',
        min: -18.0,
        max: 2.0,
        step: 0.2,
        unit: ' m/s²',
      },
      {
        key: 'substeps',
        label: '02. Physics Substeps',
        description: 'Substeps per frame (default 3 keeps 60FPS smooth on 4GB phones; higher = firmer chains).',
        min: 1,
        max: 6,
        step: 1,
        unit: 'x',
      },
      {
        key: 'solverIterations',
        label: '03. 6DOF Solver Iterations',
        description: 'btGeneric6DofSpringConstraint convergence passes per substep.',
        min: 2,
        max: 16,
        step: 1,
        unit: '',
      },
      {
        key: 'worldTimeScale',
        label: '04. Simulation Time Scale',
        description: 'Adjusts physics playback speed independent of dance FPS.',
        min: 0.25,
        max: 2.0,
        step: 0.05,
        unit: 'x',
      },
    ],
  },
  {
    id: 'material',
    title: '02. Rigid Body Material & Drag',
    subtitle: 'Linear/angular damping, collision bounce & friction from PMX Rigid Bodies',
    items: [
      {
        key: 'linearDamping',
        label: '05. Linear Air Damping',
        description: 'Controls how quickly linear swinging settles in air.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'angularDamping',
        label: '06. Angular Spin Damping',
        description: 'Controls rotational drag on hair strands, tails & skirt panels.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'restitution',
        label: '07. Collision Restitution (Bounce)',
        description: 'Rebound elasticity when rigid bodies strike limb/body colliders.',
        min: 0.0,
        max: 1.5,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'friction',
        label: '08. Surface Contact Friction',
        description: 'Tangential sliding resistance between cloth/hair and body colliders.',
        min: 0.0,
        max: 2.0,
        step: 0.05,
        unit: 'x',
      },
    ],
  },
  {
    id: 'constraints',
    title: '03. btGeneric6DofSpringConstraint',
    subtitle: 'Real PC MMD 6DOF joint springs, angle limits & Bullet additional damping',
    items: [
      {
        key: 'linearSpringScale',
        label: '09. Linear 6DOF Spring Stiffness',
        description: 'Translational spring tension holding joints to their anchor target.',
        min: 0.1,
        max: 2.5,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'angularSpringScale',
        label: '10. Angular 6DOF Spring Stiffness',
        description: 'Rotational restoring torque on joints (0.4 = soft drape, 2.0 = crisp).',
        min: 0.1,
        max: 2.5,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'angularLimitScale',
        label: '11. Joint Angle Limit Range',
        description: 'Scales PMX 6DOF rotation upper/lower clamp cones (higher = wider swing).',
        min: 0.2,
        max: 2.0,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'additionalDamping',
        label: '12. Bullet Additional Damping',
        description: 'Stabilizes jittery PMX chains during sudden teleport or fast turns.',
        min: 0.0,
        max: 1.0,
        step: 0.05,
        unit: '',
      },
    ],
  },
  {
    id: 'garments',
    title: '04. Clothes, Hair, Tail & Accessories',
    subtitle: 'Zone multipliers for PMX & auto-detected bone rigid body chains',
    items: [
      {
        key: 'hairPhysics',
        label: '13. Hair / Twin-Tail / Bangs',
        description: 'Flow intensity for front, side & back hair rigid body chains.',
        min: 0.0,
        max: 2.0,
        step: 0.05,
        unit: 'x',
        testZone: 'head',
      },
      {
        key: 'skirtPhysics',
        label: '14. Skirt / Dress / Frills',
        description: 'Cloth swing and leg-collider flare for skirt & dress chains.',
        min: 0.0,
        max: 2.0,
        step: 0.05,
        unit: 'x',
        testZone: 'hips',
      },
      {
        key: 'tailRibbonPhysics',
        label: '15. Tail / Ribbon / Cape / Ears',
        description: 'Elastic wave motion on tails, ribbons, animal ears & capes.',
        min: 0.0,
        max: 2.0,
        step: 0.05,
        unit: 'x',
        rose: true,
      },
      {
        key: 'accessoryPhysics',
        label: '16. Sleeves / Belts / Accessories',
        description: 'Secondary swing on loose sleeves, straps, pendants & ornaments.',
        min: 0.0,
        max: 2.0,
        step: 0.05,
        unit: 'x',
        testZone: 'arm_l',
      },
    ],
  },
  {
    id: 'blender_softbody',
    title: '05. Boob/Ass 6DOF, Collisions & Hand Anti-Clip',
    subtitle: 'Blender 6DOF jiggle + PC MMD arm/hand vs body anti-clipping solver',
    items: [
      {
        key: 'boobBulletJiggle',
        label: '17. Boob 6DOF Bullet Jiggle',
        description: 'Drives PMX breast rigid bodies or auto-synthesized Blender UpperBody2 6DOF springs.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
        rose: true,
        testZone: 'chest',
      },
      {
        key: 'assBulletJiggle',
        label: '18. Ass / Glute 6DOF Jiggle',
        description: 'Drives PMX glute rigid bodies or auto-synthesized LowerBody pelvis 6DOF springs.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
        rose: true,
        testZone: 'hips',
      },
      {
        key: 'collisionMargin',
        label: '19. Collision Push-Out Margin',
        description: 'Expands sphere/capsule/box collider radius to block skirt/hair clipping.',
        min: 0.3,
        max: 2.0,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'windStrength',
        label: '20. Stage Breeze Force',
        description: 'Ambient directional wind acting on dynamic hair, skirt & ribbon bodies.',
        min: 0.0,
        max: 2.5,
        step: 0.05,
        unit: 'x',
      },
      {
        key: 'handBodyAntiClip',
        label: '21. Hand-Through-Body Anti-Clip',
        description: 'Pushes dancing hands, wrists & forearms cleanly around chest, hips & thighs.',
        min: 0.0,
        max: 2.0,
        step: 0.05,
        unit: 'x',
        rose: true,
      },
      {
        key: 'handBodyMargin',
        label: '22. Body Collider Clearance',
        description: 'Adjusts anatomical chest, breast, waist & thigh shield radius against hand clipping.',
        min: 0.6,
        max: 1.8,
        step: 0.05,
        unit: 'x',
      },
    ],
  },
];
