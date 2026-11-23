// Poses des personnages Quaternius : rotations ajoutées aux os (rad, axes locaux), par-dessus l'animation de base.
import type { BonePose } from "./Glb";

export const POSES_GLB: Record<string, BonePose> = {
  telephone: { "UpperArm.R": [0, 0, 1.3], "LowerArm.R": [0, 0, 2.2], "Wrist.R": [0, 0, 0], "Head": [0, 0, -0.08] },
  triste: { "Neck": [0.08, 0, 0], "Chest": [0.12, 0, 0], "UpperArm.L": [0, 0, 0], "UpperArm.R": [0, 0, 0] },
  bras_croises: { "UpperArm.L": [0, 0, -0.6], "LowerArm.L": [0, 0, -1.8], "UpperArm.R": [0, 0, 0.6], "LowerArm.R": [0, 0, 1.8] },
  pouce: { "UpperArm.R": [0, 0, 1.0], "LowerArm.R": [0, 0, 1.4] },
};
