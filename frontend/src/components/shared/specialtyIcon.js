import { Activity, Baby, Bone, Brain, Droplets, Ear, Eye, HeartHandshake, HeartPulse, MessageCircleHeart, ScanFace, Scissors, Smile, Stethoscope, Wind } from 'lucide-react';

const MAP = {
  'heart-pulse': HeartPulse,
  baby: Baby,
  stethoscope: Stethoscope,
  'scan-face': ScanFace,
  bone: Bone,
  'heart-handshake': HeartHandshake,
  ear: Ear,
  eye: Eye,
  smile: Smile,
  brain: Brain,
};
/** Lucide icon for a specialty's icon key (falls back to a stethoscope). */
export const specialtyIcon = (key) => MAP[key] ?? Stethoscope;

/** More specific icons for specialties that share a generic key in the data. */
const BY_NAME = {
  Urology: Droplets,
  Endocrinology: Activity,
  'Chest Diseases': Wind,
  Psychiatry: MessageCircleHeart,
  'General Surgery': Scissors,
};
export const specialtyIconFor = (s) => BY_NAME[s?.name?.en] ?? specialtyIcon(s?.icon);
